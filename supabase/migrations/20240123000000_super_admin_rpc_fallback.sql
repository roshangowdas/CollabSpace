-- ==============================================================================
-- CollabSpace Migration: Server-Side Super Admin PostgreSQL RPCs
-- File: supabase/migrations/20240123000000_super_admin_rpc_fallback.sql
-- Description:
--   Provides trusted server-side PostgreSQL SECURITY DEFINER RPCs for all
--   Platform Owner Super Admin operations, enforcing `public.is_super_admin()`
--   inside PostgreSQL so /admin works securely even before Edge Functions are
--   deployed.
-- ==============================================================================

-- 1. Verify Super Admin Access
create or replace function public.super_admin_verify_access()
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if not public.is_super_admin() then
    raise exception 'Forbidden: Platform Owner Super Admin authorization required.';
  end if;

  select email::text into v_email from auth.users where id = v_uid;

  return jsonb_build_object(
    'authorized', true,
    'admin', jsonb_build_object(
      'id', v_uid,
      'email', coalesce(v_email, ''),
      'role', 'super_admin'
    )
  );
end;
$$;

-- 2. Platform Overview Stats & Trends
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

  select count(*) into v_total_users from public.profiles;
  select count(*) into v_new_users from public.profiles where created_at >= v_30d;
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

  -- 14-day daily trends
  select coalesce(jsonb_agg(jsonb_build_object('date', to_char(d::date, 'YYYY-MM-DD'), 'count', coalesce(c.cnt, 0)) order by d), '[]'::jsonb)
    into v_users_trend
    from generate_series(v_14d::date, v_now::date, interval '1 day') d
    left join (
      select created_at::date as dt, count(*) as cnt
      from public.profiles where created_at >= v_14d group by 1
    ) c on c.dt = d::date;

  select coalesce(jsonb_agg(jsonb_build_object('date', to_char(d::date, 'YYYY-MM-DD'), 'count', coalesce(c.cnt, 0)) order by d), '[]'::jsonb)
    into v_ws_trend
    from generate_series(v_14d::date, v_now::date, interval '1 day') d
    left join (
      select created_at::date as dt, count(*) as cnt
      from public.workspaces where created_at >= v_14d group by 1
    ) c on c.dt = d::date;

  select coalesce(jsonb_agg(jsonb_build_object('date', to_char(d::date, 'YYYY-MM-DD'), 'count', coalesce(c.cnt, 0)) order by d), '[]'::jsonb)
    into v_proj_trend
    from generate_series(v_14d::date, v_now::date, interval '1 day') d
    left join (
      select created_at::date as dt, count(*) as cnt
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
        jsonb_build_object('name', coalesce(w.name, 'Workspace')) as workspace,
        jsonb_build_object('full_name', coalesce(p.full_name, 'User'), 'username', coalesce(p.username, 'user')) as user
      from public.activity_logs a
      left join public.workspaces w on w.id = a.workspace_id
      left join public.profiles p on p.id = a.user_id
      order by a.created_at desc
      limit 10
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

-- 3. List Platform Users (Paginated)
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
  from public.profiles p
  left join auth.users u on u.id = p.id
  where (p_status = 'all' or p.account_status = p_status)
    and (p_verified = 'all'
      or (p_verified = 'verified' and u.email_confirmed_at is not null)
      or (p_verified = 'unverified' and u.email_confirmed_at is null))
    and (v_search = '' or lower(p.full_name) like '%' || v_search || '%'
      or lower(p.username) like '%' || v_search || '%'
      or lower(coalesce(u.email, '')) like '%' || v_search || '%');

  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) into v_users
  from (
    select
      p.id,
      p.full_name,
      p.username,
      coalesce(p.avatar_url, '') as avatar_url,
      coalesce(p.job_title, '') as job_title,
      coalesce(u.email::text, '') as email,
      (u.email_confirmed_at is not null) as email_verified,
      u.last_sign_in_at,
      p.account_status,
      p.suspended_at,
      p.created_at,
      (select count(*)::integer from public.workspace_members wm where wm.user_id = p.id) as workspaces_count,
      (select count(*)::integer from public.project_members pm where pm.user_id = p.id) as projects_count
    from public.profiles p
    left join auth.users u on u.id = p.id
    where (p_status = 'all' or p.account_status = p_status)
      and (p_verified = 'all'
        or (p_verified = 'verified' and u.email_confirmed_at is not null)
        or (p_verified = 'unverified' and u.email_confirmed_at is null))
      and (v_search = '' or lower(p.full_name) like '%' || v_search || '%'
        or lower(p.username) like '%' || v_search || '%'
        or lower(coalesce(u.email, '')) like '%' || v_search || '%')
    order by p.created_at desc
    limit v_limit offset v_offset
  ) t;

  return jsonb_build_object(
    'users', v_users,
    'pagination', jsonb_build_object('page', greatest(1, p_page), 'pageSize', v_limit, 'total', v_total)
  );
end;
$$;

-- 4. Toggle User Suspension
create or replace function public.super_admin_toggle_user_suspension(
  p_user_id uuid,
  p_suspend boolean,
  p_reason text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_admin_id uuid := auth.uid();
  v_name text;
begin
  if v_admin_id is null or not public.is_super_admin() then
    raise exception 'Forbidden: Platform Owner Super Admin authorization required.';
  end if;

  if p_user_id = v_admin_id then
    raise exception 'You cannot suspend your own Super Admin account.';
  end if;

  update auth.users
  set banned_until = case when p_suspend then now() + interval '100 years' else null end
  where id = p_user_id;

  update public.profiles
  set
    account_status = case when p_suspend then 'suspended' else 'active' end,
    suspended_at = case when p_suspend then now() else null end,
    suspended_reason = case when p_suspend then coalesce(nullif(trim(p_reason), ''), 'Suspended by Platform Owner') else null end
  where id = p_user_id
  returning full_name into v_name;

  insert into public.platform_audit_logs (admin_user_id, action, target_type, target_id, target_label, metadata)
  values (
    v_admin_id,
    case when p_suspend then 'user_suspended' else 'user_reactivated' end,
    'user',
    p_user_id::text,
    coalesce(v_name, p_user_id::text),
    jsonb_build_object('reason', p_reason)
  );

  return jsonb_build_object('success', true);
end;
$$;

-- 5. List Workspaces (Paginated)
create or replace function public.super_admin_list_workspaces(
  p_page integer default 1,
  p_page_size integer default 15,
  p_search text default '',
  p_status text default 'all'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_offset integer := greatest(0, (greatest(1, p_page) - 1) * least(50, greatest(5, p_page_size)));
  v_limit integer := least(50, greatest(5, p_page_size));
  v_search text := lower(trim(coalesce(p_search, '')));
  v_total integer := 0;
  v_workspaces jsonb;
begin
  if auth.uid() is null or not public.is_super_admin() then
    raise exception 'Forbidden: Platform Owner Super Admin authorization required.';
  end if;

  select count(*) into v_total
  from public.workspaces w
  where (p_status = 'all' or w.status = p_status)
    and (v_search = '' or lower(w.name) like '%' || v_search || '%' or lower(w.slug) like '%' || v_search || '%');

  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) into v_workspaces
  from (
    select
      w.id,
      w.name,
      w.slug,
      w.status,
      w.plan,
      w.created_at,
      jsonb_build_object('id', p.id, 'full_name', coalesce(p.full_name, 'Owner'), 'username', coalesce(p.username, 'owner')) as owner,
      (select count(*)::integer from public.workspace_members wm where wm.workspace_id = w.id) as members_count,
      (select count(*)::integer from public.projects pr where pr.workspace_id = w.id) as projects_count
    from public.workspaces w
    left join public.profiles p on p.id = w.owner_id
    where (p_status = 'all' or w.status = p_status)
      and (v_search = '' or lower(w.name) like '%' || v_search || '%' or lower(w.slug) like '%' || v_search || '%')
    order by w.created_at desc
    limit v_limit offset v_offset
  ) t;

  return jsonb_build_object(
    'workspaces', v_workspaces,
    'pagination', jsonb_build_object('page', greatest(1, p_page), 'pageSize', v_limit, 'total', v_total)
  );
end;
$$;

-- 6. Toggle Workspace Suspension
create or replace function public.super_admin_toggle_workspace_suspension(
  p_workspace_id uuid,
  p_suspend boolean,
  p_reason text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin_id uuid := auth.uid();
  v_name text;
begin
  if v_admin_id is null or not public.is_super_admin() then
    raise exception 'Forbidden: Platform Owner Super Admin authorization required.';
  end if;

  update public.workspaces
  set
    status = case when p_suspend then 'suspended' else 'active' end,
    suspended_at = case when p_suspend then now() else null end,
    suspended_reason = case when p_suspend then coalesce(nullif(trim(p_reason), ''), 'Suspended by Platform Owner') else null end
  where id = p_workspace_id
  returning name into v_name;

  insert into public.platform_audit_logs (admin_user_id, action, target_type, target_id, target_label, metadata)
  values (
    v_admin_id,
    case when p_suspend then 'workspace_suspended' else 'workspace_restored' end,
    'workspace',
    p_workspace_id::text,
    coalesce(v_name, p_workspace_id::text),
    jsonb_build_object('reason', p_reason)
  );

  return jsonb_build_object('success', true);
end;
$$;

-- 7. List Projects (Paginated)
create or replace function public.super_admin_list_projects(
  p_page integer default 1,
  p_page_size integer default 15,
  p_search text default '',
  p_status text default 'all'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_offset integer := greatest(0, (greatest(1, p_page) - 1) * least(50, greatest(5, p_page_size)));
  v_limit integer := least(50, greatest(5, p_page_size));
  v_search text := lower(trim(coalesce(p_search, '')));
  v_total integer := 0;
  v_projects jsonb;
begin
  if auth.uid() is null or not public.is_super_admin() then
    raise exception 'Forbidden: Platform Owner Super Admin authorization required.';
  end if;

  select count(*) into v_total
  from public.projects pr
  where (p_status = 'all' or pr.status = p_status)
    and (v_search = '' or lower(pr.name) like '%' || v_search || '%' or lower(pr.key) like '%' || v_search || '%');

  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) into v_projects
  from (
    select
      pr.id,
      pr.name,
      pr.key,
      pr.status,
      pr.created_at,
      jsonb_build_object('id', w.id, 'name', coalesce(w.name, 'Workspace')) as workspace,
      jsonb_build_object('id', c.id, 'full_name', coalesce(c.full_name, 'User')) as creator,
      (select count(*)::integer from public.project_members pm where pm.project_id = pr.id) as members_count,
      (select count(*)::integer from public.tasks tk where tk.project_id = pr.id) as tasks_count,
      case
        when (select count(*) from public.tasks tk where tk.project_id = pr.id) > 0
        then round(
          ((select count(*)::numeric from public.tasks tk where tk.project_id = pr.id and tk.status in ('completed', 'done')) /
          (select count(*)::numeric from public.tasks tk where tk.project_id = pr.id)) * 100
        )::integer
        else 0
      end as completion_rate
    from public.projects pr
    left join public.workspaces w on w.id = pr.workspace_id
    left join public.profiles c on c.id = pr.created_by
    where (p_status = 'all' or pr.status = p_status)
      and (v_search = '' or lower(pr.name) like '%' || v_search || '%' or lower(pr.key) like '%' || v_search || '%')
    order by pr.created_at desc
    limit v_limit offset v_offset
  ) t;

  return jsonb_build_object(
    'projects', v_projects,
    'pagination', jsonb_build_object('page', greatest(1, p_page), 'pageSize', v_limit, 'total', v_total)
  );
end;
$$;

-- 8. List Platform Activity (Paginated)
create or replace function public.super_admin_list_activity(
  p_page integer default 1,
  p_page_size integer default 20,
  p_activity_type text default 'all'
)
returns jsonb
language plpgsql
security definer
set search_path = public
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
      jsonb_build_object('id', w.id, 'name', coalesce(w.name, 'Platform')) as workspace,
      jsonb_build_object('id', p.id, 'full_name', coalesce(p.full_name, 'User'), 'username', coalesce(p.username, 'user')) as user
    from public.activity_logs a
    left join public.workspaces w on w.id = a.workspace_id
    left join public.profiles p on p.id = a.user_id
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

-- 9. List Security Events (Paginated)
create or replace function public.super_admin_list_security_events(
  p_page integer default 1,
  p_page_size integer default 20,
  p_event_type text default 'all',
  p_severity text default 'all'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_offset integer := greatest(0, (greatest(1, p_page) - 1) * least(50, greatest(10, p_page_size)));
  v_limit integer := least(50, greatest(10, p_page_size));
  v_total integer := 0;
  v_events jsonb;
  v_blocks jsonb;
  v_audit jsonb;
begin
  if auth.uid() is null or not public.is_super_admin() then
    raise exception 'Forbidden: Platform Owner Super Admin authorization required.';
  end if;

  select count(*) into v_total
  from public.auth_security_events e
  where (p_event_type = 'all' or e.event_type = p_event_type)
    and (p_severity = 'all' or e.severity = p_severity);

  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) into v_events
  from (
    select
      e.id,
      e.event_type,
      e.endpoint,
      case when e.account_hash is not null then left(e.account_hash, 10) || '…' else null end as account_hash_prefix,
      e.severity,
      e.metadata,
      e.created_at
    from public.auth_security_events e
    where (p_event_type = 'all' or e.event_type = p_event_type)
      and (p_severity = 'all' or e.severity = p_severity)
    order by e.created_at desc
    limit v_limit offset v_offset
  ) t;

  select coalesce(jsonb_agg(row_to_json(b)), '[]'::jsonb) into v_blocks
  from (
    select id, scope_type, endpoint, failed_count, blocked_until, captcha_required
    from public.auth_rate_limits
    where blocked_until > now()
    limit 20
  ) b;

  select coalesce(jsonb_agg(row_to_json(l)), '[]'::jsonb) into v_audit
  from (
    select id, action, target_type, target_label, created_at
    from public.platform_audit_logs
    order by created_at desc
    limit 15
  ) l;

  return jsonb_build_object(
    'events', v_events,
    'activeBlocks', v_blocks,
    'adminAuditLogs', v_audit,
    'pagination', jsonb_build_object('page', greatest(1, p_page), 'pageSize', v_limit, 'total', v_total)
  );
end;
$$;

-- 10. Get & Update Platform Settings
create or replace function public.super_admin_get_settings()
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_settings public.platform_settings%rowtype;
  v_email text;
begin
  if auth.uid() is null or not public.is_super_admin() then
    raise exception 'Forbidden: Platform Owner Super Admin authorization required.';
  end if;

  select * into v_settings from public.platform_settings where id = 'global';
  select email::text into v_email from auth.users where id = auth.uid();

  return jsonb_build_object(
    'settings', to_jsonb(v_settings),
    'adminEmail', coalesce(v_email, '')
  );
end;
$$;

create or replace function public.super_admin_update_settings(
  p_platform_name text,
  p_registration_enabled boolean,
  p_maintenance_mode boolean,
  p_maintenance_message text,
  p_require_email_verification boolean,
  p_max_login_failures integer,
  p_rate_limit_window_seconds integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin_id uuid := auth.uid();
  v_settings public.platform_settings%rowtype;
begin
  if v_admin_id is null or not public.is_super_admin() then
    raise exception 'Forbidden: Platform Owner Super Admin authorization required.';
  end if;

  update public.platform_settings
  set
    platform_name = left(trim(coalesce(p_platform_name, 'CollabSpace')), 60),
    registration_enabled = coalesce(p_registration_enabled, true),
    maintenance_mode = coalesce(p_maintenance_mode, false),
    maintenance_message = left(trim(coalesce(p_maintenance_message, '')), 240),
    require_email_verification = coalesce(p_require_email_verification, true),
    max_login_failures = least(20, greatest(3, coalesce(p_max_login_failures, 5))),
    rate_limit_window_seconds = least(3600, greatest(60, coalesce(p_rate_limit_window_seconds, 900))),
    updated_by = v_admin_id,
    updated_at = now()
  where id = 'global'
  returning * into v_settings;

  insert into public.platform_audit_logs (admin_user_id, action, target_type, target_id, target_label)
  values (v_admin_id, 'platform_settings_updated', 'settings', 'global', v_settings.platform_name);

  return jsonb_build_object('success', true, 'settings', to_jsonb(v_settings));
end;
$$;

-- Restrict all Super Admin RPCs to authenticated users only (enforces is_super_admin() inside)
revoke execute on function public.super_admin_verify_access() from public, anon;
grant execute on function public.super_admin_verify_access() to authenticated;

revoke execute on function public.super_admin_get_overview() from public, anon;
grant execute on function public.super_admin_get_overview() to authenticated;

revoke execute on function public.super_admin_list_users(integer, integer, text, text, text) from public, anon;
grant execute on function public.super_admin_list_users(integer, integer, text, text, text) to authenticated;

revoke execute on function public.super_admin_toggle_user_suspension(uuid, boolean, text) from public, anon;
grant execute on function public.super_admin_toggle_user_suspension(uuid, boolean, text) to authenticated;

revoke execute on function public.super_admin_list_workspaces(integer, integer, text, text) from public, anon;
grant execute on function public.super_admin_list_workspaces(integer, integer, text, text) to authenticated;

revoke execute on function public.super_admin_toggle_workspace_suspension(uuid, boolean, text) from public, anon;
grant execute on function public.super_admin_toggle_workspace_suspension(uuid, boolean, text) to authenticated;

revoke execute on function public.super_admin_list_projects(integer, integer, text, text) from public, anon;
grant execute on function public.super_admin_list_projects(integer, integer, text, text) to authenticated;

revoke execute on function public.super_admin_list_activity(integer, integer, text) from public, anon;
grant execute on function public.super_admin_list_activity(integer, integer, text) to authenticated;

revoke execute on function public.super_admin_list_security_events(integer, integer, text, text) from public, anon;
grant execute on function public.super_admin_list_security_events(integer, integer, text, text) to authenticated;

revoke execute on function public.super_admin_get_settings() from public, anon;
grant execute on function public.super_admin_get_settings() to authenticated;

revoke execute on function public.super_admin_update_settings(text, boolean, boolean, text, boolean, integer, integer) from public, anon;
grant execute on function public.super_admin_update_settings(text, boolean, boolean, text, boolean, integer, integer) to authenticated;
