-- ==============================================================================
-- CollabSpace Migration: Brute-Force Attack Prevention & Security Event Logging
-- File: supabase/migrations/20240119000000_brute_force_protection.sql
-- Description:
--   1. Creates `auth_rate_limits` for atomic, distributed, time-windowed
--      account, IP, and endpoint rate limiting with progressive delays.
--   2. Creates `auth_security_events` for privacy-conscious security auditing
--      with defined data retention (`expires_at`).
--   3. Enables strict Row Level Security (RLS) on both tables so ordinary users
--      cannot read, modify, or delete rate-limit counters or security logs.
--   4. Adds atomic PostgreSQL RPC functions (`SECURITY DEFINER`) for concurrent-safe
--      counter updates, failure recording, cooldown resets, and cleanup.
-- ==============================================================================

-- 1. Rate Limit State Table (Atomic Sliding/Window Counters)
create table if not exists public.auth_rate_limits (
  id uuid primary key default gen_random_uuid(),
  scope_type text not null check (scope_type in ('account', 'ip', 'endpoint', 'account_ip')),
  scope_key text not null,
  endpoint text not null check (
    endpoint in (
      'login',
      'signup',
      'forgot_password',
      'password_reset',
      'otp_verify',
      'otp_resend',
      'email_verification_resend',
      'admin_login'
    )
  ),
  attempt_count integer not null default 0,
  failed_count integer not null default 0,
  window_started_at timestamptz not null default now(),
  last_attempt_at timestamptz not null default now(),
  blocked_until timestamptz,
  captcha_required boolean not null default false,
  expires_at timestamptz not null default (now() + interval '30 minutes'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_auth_rate_limits_scope unique (scope_type, scope_key, endpoint)
);

-- Indexes for fast rate-limit lookups and expired-record cleanup
create index if not exists idx_auth_rate_limits_expires_at
  on public.auth_rate_limits (expires_at);

create index if not exists idx_auth_rate_limits_blocked_until
  on public.auth_rate_limits (blocked_until)
  where blocked_until is not null;

-- 2. Security Event Audit Log Table
create table if not exists public.auth_security_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null check (
    event_type in (
      'failed_login',
      'rate_limit_triggered',
      'suspicious_repeated_requests',
      'password_reset_request',
      'captcha_failed',
      'temporary_block',
      'otp_abuse',
      'signup_abuse',
      'admin_auth_failure',
      'login_success_after_failures'
    )
  ),
  endpoint text not null,
  account_hash text,
  ip_hash text,
  severity text not null default 'info' check (severity in ('info', 'warning', 'high', 'critical')),
  metadata jsonb not null default '{}'::jsonb,
  expires_at timestamptz not null default (now() + interval '30 days'),
  created_at timestamptz not null default now()
);

-- Indexes for security event querying and retention cleanup
create index if not exists idx_auth_security_events_type_created
  on public.auth_security_events (event_type, created_at desc);

create index if not exists idx_auth_security_events_account_created
  on public.auth_security_events (account_hash, created_at desc)
  where account_hash is not null;

create index if not exists idx_auth_security_events_ip_created
  on public.auth_security_events (ip_hash, created_at desc)
  where ip_hash is not null;

create index if not exists idx_auth_security_events_expires_at
  on public.auth_security_events (expires_at);

-- 3. Strict Row Level Security (RLS)
-- Ordinary users (anon & authenticated) have ZERO direct read/write/delete access.
-- All mutations occur exclusively through service_role Edge Functions or SECURITY DEFINER RPCs.
alter table public.auth_rate_limits enable row level security;
alter table public.auth_security_events enable row level security;

revoke all on public.auth_rate_limits from anon, authenticated;
revoke all on public.auth_security_events from anon, authenticated;

-- Explicit deny-all policies for anon & authenticated roles (defense-in-depth)
drop policy if exists "Deny all direct access to auth_rate_limits" on public.auth_rate_limits;
create policy "Deny all direct access to auth_rate_limits"
  on public.auth_rate_limits
  for all
  to anon, authenticated
  using (false)
  with check (false);

drop policy if exists "Deny all direct access to auth_security_events" on public.auth_security_events;
create policy "Deny all direct access to auth_security_events"
  on public.auth_security_events
  for all
  to anon, authenticated
  using (false)
  with check (false);

-- 4. Atomic Rate Limit Check & Increment Function
-- Uses INSERT ... ON CONFLICT DO UPDATE for race-condition-free concurrency safety.
create or replace function public.check_and_increment_auth_rate_limit(
  p_scope_type text,
  p_scope_key text,
  p_endpoint text,
  p_max_attempts integer default 5,
  p_window_seconds integer default 900,
  p_block_seconds integer default 900,
  p_captcha_threshold integer default 3,
  p_count_mode text default 'attempts' -- 'attempts' (for resets/resends/signup) or 'failures' (for login/otp_verify)
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_row public.auth_rate_limits%rowtype;
  v_allowed boolean := true;
  v_retry_after integer := 0;
  v_delay_ms integer := 0;
  v_effective_count integer := 0;
begin
  -- Upsert atomically, resetting window if expired and not currently blocked
  insert into public.auth_rate_limits (
    scope_type,
    scope_key,
    endpoint,
    attempt_count,
    failed_count,
    window_started_at,
    last_attempt_at,
    blocked_until,
    captcha_required,
    expires_at,
    updated_at
  )
  values (
    p_scope_type,
    p_scope_key,
    p_endpoint,
    1,
    0,
    v_now,
    v_now,
    null,
    false,
    v_now + make_interval(secs => greatest(p_window_seconds, p_block_seconds) * 2),
    v_now
  )
  on conflict (scope_type, scope_key, endpoint) do update
  set
    attempt_count = case
      when (auth_rate_limits.blocked_until is not null and auth_rate_limits.blocked_until > v_now)
        then auth_rate_limits.attempt_count + 1
      when auth_rate_limits.window_started_at + make_interval(secs => p_window_seconds) <= v_now
        then 1
      else auth_rate_limits.attempt_count + 1
    end,
    failed_count = case
      when (auth_rate_limits.blocked_until is not null and auth_rate_limits.blocked_until <= v_now)
        and (auth_rate_limits.window_started_at + make_interval(secs => p_window_seconds) <= v_now)
        then 0
      when auth_rate_limits.blocked_until is null
        and (auth_rate_limits.window_started_at + make_interval(secs => p_window_seconds) <= v_now)
        then 0
      else auth_rate_limits.failed_count
    end,
    window_started_at = case
      when (auth_rate_limits.blocked_until is null or auth_rate_limits.blocked_until <= v_now)
        and (auth_rate_limits.window_started_at + make_interval(secs => p_window_seconds) <= v_now)
        then v_now
      else auth_rate_limits.window_started_at
    end,
    blocked_until = case
      when auth_rate_limits.blocked_until is not null and auth_rate_limits.blocked_until <= v_now
        then null
      else auth_rate_limits.blocked_until
    end,
    captcha_required = case
      when (auth_rate_limits.blocked_until is null or auth_rate_limits.blocked_until <= v_now)
        and (auth_rate_limits.window_started_at + make_interval(secs => p_window_seconds) <= v_now)
        then false
      else auth_rate_limits.captcha_required
    end,
    last_attempt_at = v_now,
    expires_at = v_now + make_interval(secs => greatest(p_window_seconds, p_block_seconds) * 2),
    updated_at = v_now
  returning * into v_row;

  -- Determine effective counter based on mode
  v_effective_count := case
    when p_count_mode = 'failures' then v_row.failed_count
    else v_row.attempt_count
  end;

  -- Check active temporary block
  if v_row.blocked_until is not null and v_row.blocked_until > v_now then
    v_allowed := false;
    v_retry_after := greatest(1, ceil(extract(epoch from (v_row.blocked_until - v_now)))::integer);
  elsif v_effective_count > p_max_attempts then
    -- Threshold exceeded: apply temporary block
    v_allowed := false;
    v_retry_after := p_block_seconds;
    update public.auth_rate_limits
    set
      blocked_until = v_now + make_interval(secs => p_block_seconds),
      captcha_required = true,
      updated_at = v_now
    where id = v_row.id
    returning * into v_row;
  end if;

  -- Progressive delay calculation (in ms) before block
  if v_allowed then
    if v_row.failed_count >= 4 then
      v_delay_ms := 2500;
    elsif v_row.failed_count = 3 then
      v_delay_ms := 1000;
    end if;
  end if;

  return jsonb_build_object(
    'allowed', v_allowed,
    'attempt_count', v_row.attempt_count,
    'failed_count', v_row.failed_count,
    'retry_after_seconds', v_retry_after,
    'progressive_delay_ms', v_delay_ms,
    'captcha_required', (v_row.captcha_required or v_row.failed_count >= p_captcha_threshold),
    'blocked_until', v_row.blocked_until
  );
end;
$$;

-- 5. Atomic Failure Recorder (for login / otp_verify)
create or replace function public.record_auth_failure(
  p_scope_type text,
  p_scope_key text,
  p_endpoint text,
  p_max_failures integer default 5,
  p_window_seconds integer default 900,
  p_block_seconds integer default 900,
  p_captcha_threshold integer default 3
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_row public.auth_rate_limits%rowtype;
  v_blocked boolean := false;
  v_retry_after integer := 0;
begin
  insert into public.auth_rate_limits (
    scope_type,
    scope_key,
    endpoint,
    attempt_count,
    failed_count,
    window_started_at,
    last_attempt_at,
    captcha_required,
    expires_at,
    updated_at
  )
  values (
    p_scope_type,
    p_scope_key,
    p_endpoint,
    1,
    1,
    v_now,
    v_now,
    (1 >= p_captcha_threshold),
    v_now + make_interval(secs => greatest(p_window_seconds, p_block_seconds) * 2),
    v_now
  )
  on conflict (scope_type, scope_key, endpoint) do update
  set
    failed_count = case
      when auth_rate_limits.window_started_at + make_interval(secs => p_window_seconds) <= v_now
        then 1
      else auth_rate_limits.failed_count + 1
    end,
    window_started_at = case
      when auth_rate_limits.window_started_at + make_interval(secs => p_window_seconds) <= v_now
        then v_now
      else auth_rate_limits.window_started_at
    end,
    last_attempt_at = v_now,
    expires_at = v_now + make_interval(secs => greatest(p_window_seconds, p_block_seconds) * 2),
    updated_at = v_now
  returning * into v_row;

  if v_row.failed_count >= p_max_failures then
    v_blocked := true;
    v_retry_after := p_block_seconds;
    update public.auth_rate_limits
    set
      blocked_until = v_now + make_interval(secs => p_block_seconds),
      captcha_required = true,
      updated_at = v_now
    where id = v_row.id
    returning * into v_row;
  elsif v_row.failed_count >= p_captcha_threshold then
    update public.auth_rate_limits
    set
      captcha_required = true,
      updated_at = v_now
    where id = v_row.id
    returning * into v_row;
  end if;

  return jsonb_build_object(
    'failed_count', v_row.failed_count,
    'blocked', v_blocked,
    'retry_after_seconds', v_retry_after,
    'captcha_required', v_row.captcha_required,
    'blocked_until', v_row.blocked_until
  );
end;
$$;

-- 6. Reset Failure Counter on Successful Verification
create or replace function public.clear_auth_failures(
  p_scope_type text,
  p_scope_key text,
  p_endpoint text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.auth_rate_limits
  where scope_type = p_scope_type
    and scope_key = p_scope_key
    and endpoint = p_endpoint;
end;
$$;

-- 7. Retention Cleanup Function for Expired Records
create or replace function public.cleanup_expired_auth_security_records()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deleted_limits integer := 0;
  v_deleted_events integer := 0;
begin
  delete from public.auth_rate_limits where expires_at < now();
  get diagnostics v_deleted_limits = row_count;

  delete from public.auth_security_events where expires_at < now();
  get diagnostics v_deleted_events = row_count;

  return v_deleted_limits + v_deleted_events;
end;
$$;

-- Restrict RPC execution to service_role only (never callable directly by anon/authenticated browsers)
revoke execute on function public.check_and_increment_auth_rate_limit(text, text, text, integer, integer, integer, integer, text) from public, anon, authenticated;
revoke execute on function public.record_auth_failure(text, text, text, integer, integer, integer, integer) from public, anon, authenticated;
revoke execute on function public.clear_auth_failures(text, text, text) from public, anon, authenticated;
revoke execute on function public.cleanup_expired_auth_security_records() from public, anon, authenticated;

grant execute on function public.check_and_increment_auth_rate_limit(text, text, text, integer, integer, integer, integer, text) to service_role;
grant execute on function public.record_auth_failure(text, text, text, integer, integer, integer, integer) to service_role;
grant execute on function public.clear_auth_failures(text, text, text) to service_role;
grant execute on function public.cleanup_expired_auth_security_records() to service_role;
