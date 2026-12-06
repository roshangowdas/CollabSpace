-- ==============================================================================
-- CollabSpace Migration: Public Real-Time Landing Stats RPC (Zero PII)
-- File: supabase/migrations/20240125000000_public_landing_stats.sql
-- Description:
--   Provides a read-only SECURITY DEFINER RPC `get_public_landing_stats()`
--   that returns aggregate integer counts for the public landing page
--   without exposing any PII, emails, names, or private workspace records.
-- ==============================================================================

create or replace function public.get_public_landing_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth
as $$
declare
  v_total_users integer := 0;
  v_total_workspaces integer := 0;
  v_total_projects integer := 0;
  v_total_tasks integer := 0;
  v_completed_tasks integer := 0;
  v_total_documents integer := 0;
begin
  select count(*)::integer into v_total_users from auth.users;
  select count(*)::integer into v_total_workspaces from public.workspaces;
  select count(*)::integer into v_total_projects from public.projects;
  select count(*)::integer,
         count(*) filter (where status in ('completed', 'done'))::integer
    into v_total_tasks, v_completed_tasks
    from public.tasks;
  select count(*)::integer into v_total_documents from public.documents;

  return jsonb_build_object(
    'totalUsers', v_total_users,
    'totalWorkspaces', v_total_workspaces,
    'totalProjects', v_total_projects,
    'totalTasks', v_total_tasks,
    'completedTasks', v_completed_tasks,
    'totalDocuments', v_total_documents,
    'updatedAt', now()
  );
end;
$$;

revoke all on function public.get_public_landing_stats() from public;
grant execute on function public.get_public_landing_stats() to anon, authenticated;
