-- ==============================================================================
-- CollabSpace Migration: Super Admin Real-World User Directory & Activity Tracking
-- File: supabase/migrations/20240120000000_super_admin_real_world_directory.sql
-- Description:
--   1. Extends `activity_logs` check constraints to record real-world user
--      authentication events (`login`, `logout`, `signup`) and admin events.
--   2. Adds `record_user_activity()` RPC so authenticated users can log
--      real-world actions (login, signup, task/project activity) securely.
--   3. Adds `get_platform_users_for_admin()`, `get_platform_activities_for_admin()`,
--      and `get_platform_overview_for_admin()` RPCs (SECURITY DEFINER, gated
--      exclusively to the verified Super Administrator) so /admin displays all
--      real registered/logged-in website users and their real-world activities.
-- ==============================================================================

-- 1. Extend activity_logs action & entity_type constraints safely
alter table public.activity_logs
  drop constraint if exists activity_logs_action_check;

alter table public.activity_logs
  add constraint activity_logs_action_check
  check (
    action in (
      'created',
      'updated',
      'deleted',
      'assigned',
      'status_changed',
      'commented',
      'invited',
      'joined',
      'left',
      'archived',
      'login',
      'logout',
      'signup',
      'role_changed',
      'member_joined',
      'member_removed',
      'project_created',
      'task_completed'
    )
  );

alter table public.activity_logs
  drop constraint if exists activity_logs_entity_type_check;

alter table public.activity_logs
  add constraint activity_logs_entity_type_check
  check (
    entity_type in (
      'workspace',
      'member',
      'workspace_member',
      'project',
      'task',
      'comment',
      'message',
      'document',
      'whiteboard',
      'attachment',
      'session',
      'user'
    )
  );

-- 2. Helper: Verify Super Admin identity from JWT
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) = '0243roshan@gmail.com';
$$;

-- 3. Secure RPC: Record real-world user activity (login, signup, logout, workspace events)
-- Always uses auth.uid() to prevent user_id spoofing.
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

  -- If no workspace specified, resolve user's primary workspace
  if v_ws_id is null then
    select workspace_id into v_ws_id
    from public.workspace_members
    where user_id = v_user_id
    order by created_at asc
    limit 1;
  end if;

  -- If user has no workspace yet, check if they own one
  if v_ws_id is null then
    select id into v_ws_id
    from public.workspaces
    where owner_id = v_user_id
    order by created_at asc
    limit 1;
  end if;

  -- Cannot insert into activity_logs without a workspace_id (FK NOT NULL)
  if v_ws_id is null then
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
    p_action,
    p_entity_type,
    coalesce(p_entity_id, v_user_id),
    coalesce(p_entity_title, ''),
    coalesce(p_details, '{}'::jsonb)
  )
  returning id into v_log_id;

  return v_log_id;
end;
$$;

-- 4. Secure RPC: Platform-wide Registered & Logged-In Users Directory for Super Admin
create or replace function public.get_platform_users_for_admin()
returns table (
  id uuid,
  user_id uuid,
  full_name text,
  username text,
  email text,
  avatar_url text,
  bio text,
  job_title text,
  role text,
  workspace_names text,
  joined_at timestamptz,
  last_sign_in_at timestamptz,
  email_confirmed_at timestamptz
)
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if auth.uid() is null or not public.is_super_admin() then
    raise exception 'Forbidden: Super Administrator privileges required';
  end if;

  return query
  select
    p.id as id,
    p.id as user_id,
    p.full_name,
    p.username,
    u.email::text,
    p.avatar_url,
    p.bio,
    coalesce(p.job_title, '') as job_title,
    coalesce(
      (
        select wm.role
        from public.workspace_members wm
        where wm.user_id = p.id
        order by wm.created_at asc
        limit 1
      ),
      p.role,
      'Member'
    ) as role,
    coalesce(
      (
        select string_agg(w.name, ', ' order by w.created_at asc)
        from public.workspace_members wm
        join public.workspaces w on w.id = wm.workspace_id
        where wm.user_id = p.id
      ),
      'Personal'
    ) as workspace_names,
    p.created_at as joined_at,
    u.last_sign_in_at,
    u.email_confirmed_at
  from public.profiles p
  left join auth.users u on u.id = p.id
  order by coalesce(u.last_sign_in_at, p.created_at) desc;
end;
$$;

-- 5. Secure RPC: Platform-wide Activity Feed for Super Admin
create or replace function public.get_platform_activities_for_admin(
  p_limit integer default 100
)
returns table (
  id uuid,
  workspace_id uuid,
  workspace_name text,
  user_id uuid,
  action text,
  entity_type text,
  entity_id uuid,
  entity_title text,
  details jsonb,
  created_at timestamptz,
  user_full_name text,
  user_username text,
  user_avatar_url text
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_super_admin() then
    raise exception 'Forbidden: Super Administrator privileges required';
  end if;

  return query
  select
    a.id,
    a.workspace_id,
    coalesce(w.name, 'Workspace') as workspace_name,
    a.user_id,
    a.action,
    a.entity_type,
    a.entity_id,
    a.entity_title,
    a.details,
    a.created_at,
    coalesce(p.full_name, 'User') as user_full_name,
    coalesce(p.username, 'user') as user_username,
    coalesce(p.avatar_url, '') as user_avatar_url
  from public.activity_logs a
  left join public.profiles p on p.id = a.user_id
  left join public.workspaces w on w.id = a.workspace_id
  order by a.created_at desc
  limit greatest(1, least(coalesce(p_limit, 100), 250));
end;
$$;

-- 6. Secure RPC: Platform-wide Overview Statistics for Super Admin
create or replace function public.get_platform_overview_for_admin()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total_users integer := 0;
  v_total_workspaces integer := 0;
  v_total_projects integer := 0;
  v_active_projects integer := 0;
  v_total_tasks integer := 0;
  v_completed_tasks integer := 0;
  v_in_progress_tasks integer := 0;
  v_overdue_tasks integer := 0;
  v_pending_invites integer := 0;
begin
  if auth.uid() is null or not public.is_super_admin() then
    raise exception 'Forbidden: Super Administrator privileges required';
  end if;

  select count(*) into v_total_users from public.profiles;
  select count(*) into v_total_workspaces from public.workspaces;
  select count(*) into v_total_projects from public.projects;
  select count(*) into v_active_projects from public.projects where status = 'active';
  select count(*) into v_total_tasks from public.tasks;
  select count(*) into v_completed_tasks from public.tasks where status in ('completed', 'done');
  select count(*) into v_in_progress_tasks from public.tasks where status in ('in_progress', 'in_review');
  select count(*) into v_overdue_tasks
    from public.tasks
    where due_date is not null and due_date < now() and status not in ('completed', 'done');
  select count(*) into v_pending_invites from public.invitations where status = 'pending';

  return jsonb_build_object(
    'totalMembers', v_total_users,
    'totalWorkspaces', v_total_workspaces,
    'totalProjects', v_total_projects,
    'activeProjects', v_active_projects,
    'pendingInvites', v_pending_invites,
    'totalTasks', v_total_tasks,
    'completedTasks', v_completed_tasks,
    'inProgressTasks', v_in_progress_tasks,
    'overdueTasks', v_overdue_tasks,
    'completionRate', case when v_total_tasks > 0 then round((v_completed_tasks::numeric / v_total_tasks) * 100) else 0 end
  );
end;
$$;

-- Restrict Super Admin RPCs to authenticated users (function body checks is_super_admin())
revoke execute on function public.is_super_admin() from public;
grant execute on function public.is_super_admin() to authenticated;

revoke execute on function public.record_user_activity(uuid, text, text, uuid, text, jsonb) from public, anon;
grant execute on function public.record_user_activity(uuid, text, text, uuid, text, jsonb) to authenticated;

revoke execute on function public.get_platform_users_for_admin() from public, anon;
grant execute on function public.get_platform_users_for_admin() to authenticated;

revoke execute on function public.get_platform_activities_for_admin(integer) from public, anon;
grant execute on function public.get_platform_activities_for_admin(integer) to authenticated;

revoke execute on function public.get_platform_overview_for_admin() from public, anon;
grant execute on function public.get_platform_overview_for_admin() to authenticated;
