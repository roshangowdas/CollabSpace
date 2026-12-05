// ==============================================================================
// CollabSpace Service: Platform Owner (Super Admin) API Client
// File: src/services/superAdmin.js
// Description:
//   Communicates with the trusted `super-admin-api` Supabase Edge Function,
//   falling back to server-side PostgreSQL SECURITY DEFINER RPCs when the Edge
//   Function is not yet deployed. Both layers strictly verify `platform_admins`
//   on the server. Never uses hardcoded emails, localStorage checks, or mock data.
// ==============================================================================

import { supabase, isSupabaseConfigured } from '@/integrations/supabase'

export class SuperAdminError extends Error {
  constructor(message, status = 500) {
    super(message)
    this.name = 'SuperAdminError'
    this.status = status
  }
}

async function callSuperAdminRpc(action, payload = {}) {
  let rpcName = null
  let rpcArgs = {}

  switch (action) {
    case 'verify_access':
      rpcName = 'super_admin_verify_access'
      break
    case 'get_overview':
      rpcName = 'super_admin_get_overview'
      break
    case 'list_users':
      rpcName = 'super_admin_list_users'
      rpcArgs = {
        p_page: payload.page ?? 1,
        p_page_size: payload.pageSize ?? 15,
        p_search: payload.search ?? '',
        p_status: payload.status ?? 'all',
        p_verified: payload.verified ?? 'all',
      }
      break
    case 'toggle_user_suspension':
      rpcName = 'super_admin_toggle_user_suspension'
      rpcArgs = {
        p_user_id: payload.userId,
        p_suspend: Boolean(payload.suspend),
        p_reason: payload.reason ?? '',
      }
      break
    case 'list_workspaces':
      rpcName = 'super_admin_list_workspaces'
      rpcArgs = {
        p_page: payload.page ?? 1,
        p_page_size: payload.pageSize ?? 15,
        p_search: payload.search ?? '',
        p_status: payload.status ?? 'all',
      }
      break
    case 'toggle_workspace_suspension':
      rpcName = 'super_admin_toggle_workspace_suspension'
      rpcArgs = {
        p_workspace_id: payload.workspaceId,
        p_suspend: Boolean(payload.suspend),
        p_reason: payload.reason ?? '',
      }
      break
    case 'list_projects':
      rpcName = 'super_admin_list_projects'
      rpcArgs = {
        p_page: payload.page ?? 1,
        p_page_size: payload.pageSize ?? 15,
        p_search: payload.search ?? '',
        p_status: payload.status ?? 'all',
      }
      break
    case 'list_activity':
      rpcName = 'super_admin_list_activity'
      rpcArgs = {
        p_page: payload.page ?? 1,
        p_page_size: payload.pageSize ?? 20,
        p_activity_type: payload.activityType ?? 'all',
      }
      break
    case 'list_security_events':
      rpcName = 'super_admin_list_security_events'
      rpcArgs = {
        p_page: payload.page ?? 1,
        p_page_size: payload.pageSize ?? 20,
        p_event_type: payload.eventType ?? 'all',
        p_severity: payload.severity ?? 'all',
      }
      break
    case 'get_settings':
      rpcName = 'super_admin_get_settings'
      break
    case 'update_settings':
      rpcName = 'super_admin_update_settings'
      rpcArgs = {
        p_platform_name: payload.platform_name ?? 'CollabSpace',
        p_registration_enabled: Boolean(payload.registration_enabled),
        p_maintenance_mode: Boolean(payload.maintenance_mode),
        p_maintenance_message: payload.maintenance_message ?? '',
        p_require_email_verification: Boolean(payload.require_email_verification),
        p_max_login_failures: Number(payload.max_login_failures ?? 5),
        p_rate_limit_window_seconds: Number(payload.rate_limit_window_seconds ?? 900),
      }
      break
    default:
      throw new SuperAdminError(
        'This detailed inspection requires deploying the super-admin-api Edge Function.',
        503
      )
  }

  const { data, error } = await supabase.rpc(rpcName, rpcArgs)
  if (error) {
    const msg = error.message || 'Database authorization failed.'
    if (msg.toLowerCase().includes('forbidden')) {
      throw new SuperAdminError(msg, 403)
    }
    if (msg.toLowerCase().includes('authentication required')) {
      throw new SuperAdminError(msg, 401)
    }
    if (msg.toLowerCase().includes('could not find the function') || error.code === 'PGRST202') {
      throw new SuperAdminError(
        'Platform Admin backend migrations have not been applied to Supabase yet. Run `npx supabase db push` (or apply the SQL migrations in Supabase SQL Editor).',
        503
      )
    }
    throw new SuperAdminError(msg, 500)
  }

  return data
}

async function callSuperAdminApi(action, payload = {}) {
  if (!isSupabaseConfigured) {
    throw new SuperAdminError('Supabase backend is not configured.', 503)
  }

  const { data, error } = await supabase.functions.invoke('super-admin-api', {
    body: { action, ...payload },
  })

  if (error) {
    const context = error.context
    let status = 500
    let message = error.message || 'Unable to reach Platform Owner Admin API.'

    if (context && typeof context.json === 'function') {
      status = context.status || 500
      try {
        const body = await context.json()
        if (body?.error) message = body.error
      } catch {
        // Ignore body parse failure
      }
      throw new SuperAdminError(message, status)
    }

    // Edge Function unreachable / not deployed yet -> fall back to PostgreSQL SECURITY DEFINER RPCs
    const msgLower = String(message).toLowerCase()
    if (
      msgLower.includes('failed to send a request') ||
      msgLower.includes('fetch failed') ||
      msgLower.includes('functionsrelayerror') ||
      msgLower.includes('not found')
    ) {
      return callSuperAdminRpc(action, payload)
    }

    throw new SuperAdminError(message, status)
  }

  if (data?.error) {
    throw new SuperAdminError(data.error, 400)
  }

  return data
}

export async function verifySuperAdminAccess() {
  return callSuperAdminApi('verify_access')
}

export async function fetchPlatformOverview() {
  return callSuperAdminApi('get_overview')
}

export async function fetchPlatformUsers({
  page = 1,
  pageSize = 15,
  search = '',
  status = 'all',
  verified = 'all',
} = {}) {
  return callSuperAdminApi('list_users', { page, pageSize, search, status, verified })
}

export async function fetchPlatformUserDetails(userId) {
  return callSuperAdminApi('get_user_details', { userId })
}

export async function togglePlatformUserSuspension({ userId, suspend, reason = '' }) {
  return callSuperAdminApi('toggle_user_suspension', { userId, suspend, reason })
}

export async function fetchPlatformWorkspaces({
  page = 1,
  pageSize = 15,
  search = '',
  status = 'all',
} = {}) {
  return callSuperAdminApi('list_workspaces', { page, pageSize, search, status })
}

export async function fetchPlatformWorkspaceDetails(workspaceId) {
  return callSuperAdminApi('get_workspace_details', { workspaceId })
}

export async function togglePlatformWorkspaceSuspension({ workspaceId, suspend, reason = '' }) {
  return callSuperAdminApi('toggle_workspace_suspension', { workspaceId, suspend, reason })
}

export async function fetchPlatformProjects({
  page = 1,
  pageSize = 15,
  search = '',
  status = 'all',
} = {}) {
  return callSuperAdminApi('list_projects', { page, pageSize, search, status })
}

export async function fetchPlatformActivity({
  page = 1,
  pageSize = 20,
  activityType = 'all',
} = {}) {
  return callSuperAdminApi('list_activity', { page, pageSize, activityType })
}

export async function fetchPlatformSecurityEvents({
  page = 1,
  pageSize = 20,
  eventType = 'all',
  severity = 'all',
} = {}) {
  return callSuperAdminApi('list_security_events', { page, pageSize, eventType, severity })
}

export async function fetchPlatformSettings() {
  return callSuperAdminApi('get_settings')
}

export async function updatePlatformSettings(settings) {
  return callSuperAdminApi('update_settings', settings)
}
