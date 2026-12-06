-- ==============================================================================
-- CollabSpace Migration: Super Admin Exclusive Real-World Users & Activity
-- File: supabase/migrations/20240124000000_super_admin_exclusive_and_real_activity.sql
-- Description:
--   1. Makes activity_logs.workspace_id nullable so platform-level user events
--      ('login', 'signup', 'logout') are ALWAYS recorded even before a user
--      creates or joins a workspace.
--   2. Updates record_user_activity() to record user auth events regardless of
--      whether the user currently belongs to a workspace.
--   3. Updates super_admin_get_overview(), super_admin_list_users(), and
--      super_admin_list_activity() to source directly from auth.users LEFT JOIN
--      public.profiles so 100% of registered & logged-in users and their real
--      login timestamps / activities appear in /admin.
-- ==============================================================================

-- 1. Allow platform-level auth activity logs without a workspace_id
alter table public.activity_logs
  alter column workspace_id drop not null;

-- 2. Update record_user_activity() so login/signup/logout always persist
create or replace function public.record_user_activity(
  p_workspace_id uuid default null,
  p_action text default 'login',
  p_entity_type text default 'session',
  p_entity_id uuid default null,
  p_entity_title text default '',
  p_details jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_ws_id uuid := p_workspace_id;
  v_log_id uuid;
begin
  if v_user_id is null then
    return null;
  end if;

  if v_ws_id is null then
    select wm.workspace_id
      into v_ws_id
      from public.workspace_members wm
      where wm.user_id = v_user_id
      order by wm.created_at asc
      limit 1;
  end if;

  -- For non-platform actions that require a workspace, skip only if user has no workspace
  if v_ws_id is null and p_action not in ('login', 'logout', 'signup') then
    return null;
  end if;

  insert into public.activity_logs (
    workspace_id,
    user_id,
    action,
    entity_type,
    entity_id,
    entity_title,
    details
  )
  values (
    v_ws_id,
    v_user_id,
    coalesce(nullif(p_action, ''), 'login'),
    coalesce(nullif(p_entity_type, ''), 'session'),
    coalesce(p_entity_id, v_user_id),
    coalesce(p_entity_title, ''),
    coalesce(p_details, '{}'::jsonb)
  )
  returning id into v_log_id;

  return v_log_id;
end;
$$;

revoke execute on function public.record_user_activity(uuid, text, text, uuid, text, jsonb) from public, anon;
grant execute on function public.record_user_activity(uuid, text, text, uuid, text, jsonb) to authenticated;

-- 3. Update super_admin_get_overview() to count real auth.users & join auth.users in recentActivity
create or replace function public.super_admin_get_overview()
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_now timestamptz := now();
  v_30d timestamptz := v_now - interval '30 days';
  v_14d timestamptz := date_trunc('day', v_now - interval '13 days');
  v_total_users integer := 0;
  v_active_users integer := 0;
  v_new_users integer := 0;
  v_suspended_users integer := 0;
  v_total_workspaces integer := 0;
  v_suspended_workspaces integer := 0;
  v_total_projects integer := 0;
  v_total_tasks integer := 0;
  v_completed_tasks integer := 0;
  v_pending_tasks integer := 0;
  v_sec_count integer := 0;
  v_users_trend jsonb;
  v_ws_trend jsonb;
  v_proj_trend jsonb;
  v_recent_activity jsonb;
  v_sec_summary jsonb;
begin
  if auth.uid() is null or not public.is_super_admin() then
    raise exception 'Forbidden: Platform Owner Super Admin authorization required.';
  end if;

  select count(*) into v_total_users from auth.users;
  select count(*) into v_new_users from auth.users where created_at >= v_30d;
  select count(*) into v_suspended_users from public.profiles where account_status = 'suspended';
  select count(*) into v_active_users from auth.users where last_sign_in_at >= v_30d;

  select count(*), count(*) filter (where status = 'suspended')
    into v_total_workspaces, v_suspended_workspaces
    from public.workspaces;

  select count(*) into v_total_projects from public.projects;

  select count(*), count(*) filter (where status in ('completed', 'done'))
    into v_total_tasks, v_completed_tasks
    from public.tasks;
  v_pending_tasks := greatest(0, v_total_tasks - v_completed_tasks);

  select count(*) into v_sec_count from public.auth_security_events;

  -- 14-day daily trends from real auth.users, workspaces, and projects
  select coalesce(jsonb_agg(jsonb_build_object('date', to_char(d::date, 'YYYY-MM-DD'), 'count', coalesce(c.cnt, 0)) order by d), '[]'::jsonb)
    into v_users_trend
    from generate_series(v_14d::date, v_now::date, '1 day'::interval) d
    left join (
      select date_trunc('day', created_at)::date as dt, count(*)::integer as cnt
      from auth.users where created_at >= v_14d group by 1
    ) c on c.dt = d::date;

  select coalesce(jsonb_agg(jsonb_build_object('date', to_char(d::date, 'YYYY-MM-DD'), 'count', coalesce(c.cnt, 0)) order by d), '[]'::jsonb)
    into v_ws_trend
    from generate_series(v_14d::date, v_now::date, '1 day'::interval) d
    left join (
      select date_trunc('day', created_at)::date as dt, count(*)::integer as cnt
      from public.workspaces where created_at >= v_14d group by 1
    ) c on c.dt = d::date;

  select coalesce(jsonb_agg(jsonb_build_object('date', to_char(d::date, 'YYYY-MM-DD'), 'count', coalesce(c.cnt, 0)) order by d), '[]'::jsonb)
    into v_proj_trend
    from generate_series(v_14d::date, v_now::date, '1 day'::interval) d
    left join (
      select date_trunc('day', created_at)::date as dt, count(*)::integer as cnt
      from public.projects where created_at >= v_14d group by 1
    ) c on c.dt = d::date;

  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
    into v_recent_activity
    from (
      select
        a.id,
        a.action,
        a.entity_type,
        a.entity_title,
        a.created_at,
        jsonb_build_object('name', coalesce(w.name, 'Platform Auth')) as workspace,
        jsonb_build_object(
          'full_name', coalesce(nullif(p.full_name, ''), nullif(u.raw_user_meta_data->>'full_name', ''), split_part(coalesce(u.email, ''), '@', 1), 'User'),
          'username', coalesce(nullif(p.username, ''), split_part(coalesce(u.email, ''), '@', 1), 'user'),
          'email', coalesce(u.email::text, '')
        ) as user
      from public.activity_logs a
      left join public.workspaces w on w.id = a.workspace_id
      left join public.profiles p on p.id = a.user_id
      left join auth.users u on u.id = a.user_id
      order by a.created_at desc
      limit 15
    ) t;

  select coalesce(jsonb_agg(jsonb_build_object('eventType', event_type, 'count', cnt)), '[]'::jsonb)
    into v_sec_summary
    from (
      select event_type, count(*)::integer as cnt
      from public.auth_security_events
      group by event_type
      order by cnt desc
    ) s;

  return jsonb_build_object(
    'stats', jsonb_build_object(
      'totalUsers', v_total_users,
      'activeUsers', v_active_users,
      'newUsers', v_new_users,
      'suspendedUsers', v_suspended_users,
      'totalWorkspaces', v_total_workspaces,
      'suspendedWorkspaces', v_suspended_workspaces,
      'totalProjects', v_total_projects,
      'totalTasks', v_total_tasks,
      'completedTasks', v_completed_tasks,
      'pendingTasks', v_pending_tasks,
      'securityEventsCount', v_sec_count
    ),
    'trends', jsonb_build_object(
      'users', v_users_trend,
      'workspaces', v_ws_trend,
      'projects', v_proj_trend
    ),
    'recentActivity', v_recent_activity,
    'securitySummary', v_sec_summary
  );
end;
$$;

-- 4. Update super_admin_list_users() to query auth.users LEFT JOIN public.profiles
create or replace function public.super_admin_list_users(
  p_page integer default 1,
  p_page_size integer default 15,
  p_search text default '',
  p_status text default 'all',
  p_verified text default 'all'
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_offset integer := greatest(0, (greatest(1, p_page) - 1) * least(50, greatest(5, p_page_size)));
  v_limit integer := least(50, greatest(5, p_page_size));
  v_search text := lower(trim(coalesce(p_search, '')));
  v_total integer := 0;
  v_users jsonb;
begin
  if auth.uid() is null or not public.is_super_admin() then
    raise exception 'Forbidden: Platform Owner Super Admin authorization required.';
  end if;

  select count(*) into v_total
  from auth.users u
  left join public.profiles p on p.id = u.id
  where (p_status = 'all' or coalesce(p.account_status, 'active') = p_status)
    and (p_verified = 'all'
      or (p_verified = 'verified' and u.email_confirmed_at is not null)
      or (p_verified = 'unverified' and u.email_confirmed_at is null))
    and (
      v_search = ''
      or lower(coalesce(p.full_name, u.raw_user_meta_data->>'full_name', '')) like '%' || v_search || '%'
      or lower(coalesce(p.username, '')) like '%' || v_search || '%'
      or lower(coalesce(u.email, '')) like '%' || v_search || '%'
    );

  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) into v_users
  from (
    select
      u.id,
      coalesce(nullif(p.full_name, ''), nullif(u.raw_user_meta_data->>'full_name', ''), split_part(coalesce(u.email, ''), '@', 1), 'User') as full_name,
      coalesce(nullif(p.username, ''), split_part(coalesce(u.email, ''), '@', 1), 'user') as username,
      coalesce(p.avatar_url, '') as avatar_url,
      coalesce(p.job_title, u.raw_user_meta_data->>'job_title', '') as job_title,
      coalesce(u.email::text, '') as email,
      (u.email_confirmed_at is not null) as email_verified,
      u.last_sign_in_at,
      coalesce(p.account_status, 'active') as account_status,
      p.suspended_at,
      coalesce(p.created_at, u.created_at) as created_at,
      (select count(*)::integer from public.workspace_members wm where wm.user_id = u.id) as workspaces_count,
      (select count(*)::integer from public.project_members pm where pm.user_id = u.id) as projects_count
    from auth.users u
    left join public.profiles p on p.id = u.id
    where (p_status = 'all' or coalesce(p.account_status, 'active') = p_status)
      and (p_verified = 'all'
        or (p_verified = 'verified' and u.email_confirmed_at is not null)
        or (p_verified = 'unverified' and u.email_confirmed_at is null))
      and (
        v_search = ''
        or lower(coalesce(p.full_name, u.raw_user_meta_data->>'full_name', '')) like '%' || v_search || '%'
        or lower(coalesce(p.username, '')) like '%' || v_search || '%'
        or lower(coalesce(u.email, '')) like '%' || v_search || '%'
      )
    order by coalesce(u.last_sign_in_at, u.created_at) desc
    limit v_limit offset v_offset
  ) t;

  return jsonb_build_object(
    'users', v_users,
    'pagination', jsonb_build_object('page', greatest(1, p_page), 'pageSize', v_limit, 'total', v_total)
  );
end;
$$;

-- 5. Update super_admin_list_activity() to join auth.users for real user identity
create or replace function public.super_admin_list_activity(
  p_page integer default 1,
  p_page_size integer default 20,
  p_activity_type text default 'all'
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_offset integer := greatest(0, (greatest(1, p_page) - 1) * least(50, greatest(10, p_page_size)));
  v_limit integer := least(50, greatest(10, p_page_size));
  v_total integer := 0;
  v_activities jsonb;
begin
  if auth.uid() is null or not public.is_super_admin() then
    raise exception 'Forbidden: Platform Owner Super Admin authorization required.';
  end if;

  select count(*) into v_total
  from public.activity_logs a
  where (p_activity_type = 'all' or a.action = p_activity_type);

  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) into v_activities
  from (
    select
      a.id,
      a.action,
      a.entity_type,
      a.entity_title,
      a.created_at,
      jsonb_build_object('id', w.id, 'name', coalesce(w.name, 'Platform Auth')) as workspace,
      jsonb_build_object(
        'id', a.user_id,
        'full_name', coalesce(nullif(p.full_name, ''), nullif(u.raw_user_meta_data->>'full_name', ''), split_part(coalesce(u.email, ''), '@', 1), 'User'),
        'username', coalesce(nullif(p.username, ''), split_part(coalesce(u.email, ''), '@', 1), 'user'),
        'email', coalesce(u.email::text, '')
      ) as user
    from public.activity_logs a
    left join public.workspaces w on w.id = a.workspace_id
    left join public.profiles p on p.id = a.user_id
    left join auth.users u on u.id = a.user_id
    where (p_activity_type = 'all' or a.action = p_activity_type)
    order by a.created_at desc
    limit v_limit offset v_offset
  ) t;

  return jsonb_build_object(
    'activities', v_activities,
    'pagination', jsonb_build_object('page', greatest(1, p_page), 'pageSize', v_limit, 'total', v_total)
  );
end;
$$;
