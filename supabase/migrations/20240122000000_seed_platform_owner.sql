-- ==============================================================================
-- CollabSpace Migration: Assign Verified Platform Owner (Super Admin)
-- File: supabase/migrations/20240122000000_seed_platform_owner.sql
-- Description:
--   Assigns the exclusive Platform Owner Super Admin role in `platform_admins`
--   to the specified Supabase Auth user UID (`1b73c3f8-612a-4173-8a35-412fe40c9aa7`).
--   Deactivates any other platform_admins rows so only this single Platform
--   Owner can access the Super Admin Dashboard.
-- ==============================================================================

do $$
declare
  v_owner_uid uuid := '1b73c3f8-612a-4173-8a35-412fe40c9aa7';
begin
  -- Ensure only this single Platform Owner is active
  update public.platform_admins
  set is_active = false, updated_at = now()
  where user_id <> v_owner_uid;

  -- Assign super_admin if the user exists in auth.users
  if exists (select 1 from auth.users where id = v_owner_uid) then
    insert into public.platform_admins (user_id, role, is_active, assigned_by)
    values (v_owner_uid, 'super_admin', true, v_owner_uid)
    on conflict (user_id) do update
    set
      role = 'super_admin',
      is_active = true,
      updated_at = now();
  end if;
end $$;
