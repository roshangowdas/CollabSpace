-- ==============================================================================
-- CollabSpace Migration: Platform Owner (Super Admin) Authorization & Governance
-- File: supabase/migrations/20240121000000_platform_super_admin.sql
-- Description:
--   1. Creates `public.platform_admins` for trusted server-side Super Admin
--      role assignment (completely separate from workspace Owner/Admin roles).
--   2. Replaces `public.is_super_admin()` to check `platform_admins` instead of
--      any hardcoded email.
--   3. Creates `public.platform_settings` for platform-wide configuration.
--   4. Creates `public.platform_audit_logs` for immutable platform owner actions.
--   5. Adds non-destructive suspension metadata columns on `profiles` and
--      `workspaces`, plus performance indexes for server-side pagination.
--   6. Enforces strict Row Level Security (RLS) on all new tables.
-- ==============================================================================

-- 1. Platform Admins Table (Server-Side Super Admin Role Assignment)
create table if not exists public.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'super_admin' check (role in ('super_admin')),
  is_active boolean not null default true,
  assigned_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.platform_admins enable row level security;

-- Users can only inspect their own platform_admins row; nobody can self-insert/update/delete via client
drop policy if exists "Users can view own platform_admin status" on public.platform_admins;
create policy "Users can view own platform_admin status"
  on public.platform_admins for select
  to authenticated
  using (auth.uid() = user_id);

revoke insert, update, delete on public.platform_admins from anon, authenticated;

-- 2. Trusted Server-Side Super Admin Check (replaces hardcoded email check)
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.platform_admins pa
    where pa.user_id = auth.uid()
      and pa.is_active = true
      and pa.role = 'super_admin'
  );
$$;

revoke execute on function public.is_super_admin() from public, anon;
grant execute on function public.is_super_admin() to authenticated, service_role;

-- 3. Non-Destructive Suspension Columns on Profiles & Workspaces
alter table public.profiles
  add column if not exists account_status text not null default 'active'
  check (account_status in ('active', 'suspended'));

alter table public.profiles
  add column if not exists suspended_at timestamptz;

alter table public.profiles
  add column if not exists suspended_reason text;

alter table public.workspaces
  add column if not exists status text not null default 'active'
  check (status in ('active', 'suspended'));

alter table public.workspaces
  add column if not exists suspended_at timestamptz;

alter table public.workspaces
  add column if not exists suspended_reason text;

-- 4. Platform-Wide Settings Table (Single Global Row)
create table if not exists public.platform_settings (
  id text primary key default 'global' check (id = 'global'),
  platform_name text not null default 'CollabSpace',
  registration_enabled boolean not null default true,
  maintenance_mode boolean not null default false,
  maintenance_message text not null default 'CollabSpace is currently undergoing scheduled maintenance.',
  require_email_verification boolean not null default true,
  max_login_failures integer not null default 5 check (max_login_failures between 3 and 20),
  rate_limit_window_seconds integer not null default 900 check (rate_limit_window_seconds between 60 and 3600),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (id)
values ('global')
on conflict (id) do nothing;

alter table public.platform_settings enable row level security;

drop policy if exists "Only Super Admins can view platform settings" on public.platform_settings;
create policy "Only Super Admins can view platform settings"
  on public.platform_settings for select
  to authenticated
  using (public.is_super_admin());

revoke insert, update, delete on public.platform_settings from anon, authenticated;

-- 5. Immutable Platform Owner Audit Logs
create table if not exists public.platform_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid references auth.users(id) on delete set null,
  action text not null check (
    action in (
      'user_suspended',
      'user_reactivated',
      'workspace_suspended',
      'workspace_restored',
      'platform_settings_updated',
      'super_admin_verified'
    )
  ),
  target_type text not null check (target_type in ('user', 'workspace', 'settings', 'session')),
  target_id text,
  target_label text default '',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.platform_audit_logs enable row level security;

drop policy if exists "Only Super Admins can view platform audit logs" on public.platform_audit_logs;
create policy "Only Super Admins can view platform audit logs"
  on public.platform_audit_logs for select
  to authenticated
  using (public.is_super_admin());

revoke insert, update, delete on public.platform_audit_logs from anon, authenticated;

-- 6. Performance Indexes for Server-Side Pagination & Aggregation
create index if not exists idx_profiles_status_created
  on public.profiles (account_status, created_at desc);

create index if not exists idx_workspaces_status_created
  on public.workspaces (status, created_at desc);

create index if not exists idx_projects_status_created
  on public.projects (status, created_at desc);

create index if not exists idx_platform_audit_logs_created
  on public.platform_audit_logs (created_at desc);
