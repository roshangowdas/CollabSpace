// ==============================================================================
// Supabase Edge Function: super-admin-api
// File: supabase/functions/super-admin-api/index.ts
// Description:
//   Trusted server-side API exclusively for the CollabSpace Platform Owner
//   (Super Admin) verified against `public.platform_admins`.
//   Workspace Owners and Workspace Admins are strictly denied access (403).
//   Never exposes passwords, auth secrets, private messages, or documents.
// ==============================================================================

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function jsonResponse(payload: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  })
}

async function hashAccountEmail(email: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${email.trim().toLowerCase()}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function buildDailyTrend(dates: string[], days = 14) {
  const map = new Map<string, number>()
  const now = new Date()
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now)
    d.setUTCDate(now.getUTCDate() - i)
    const key = d.toISOString().slice(0, 10)
    map.set(key, 0)
  }
  for (const iso of dates) {
    if (!iso) continue
    const key = iso.slice(0, 10)
    if (map.has(key)) {
      map.set(key, (map.get(key) || 0) + 1)
    }
  }
  return Array.from(map.entries()).map(([date, count]) => ({ date, count }))
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
  const salt = Deno.env.get('AUTH_SECURITY_SALT') || supabaseServiceKey.slice(0, 32) || 'collabspace-auth-guard'

  if (!supabaseUrl || !supabaseServiceKey || !supabaseAnonKey) {
    return jsonResponse({ error: 'Server configuration missing.' }, 500)
  }

  // 1. Verify caller JWT
  const authHeader = req.headers.get('Authorization')
  if (!authHeader) {
    return jsonResponse({ error: 'Authentication required.' }, 401)
  }

  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  })
  const {
    data: { user },
    error: authErr,
  } = await userClient.auth.getUser()

  if (authErr || !user) {
    return jsonResponse({ error: 'Invalid or expired session.' }, 401)
  }

  // 2. Verify trusted server-side Platform Super Admin role
  const adminClient = createClient(supabaseUrl, supabaseServiceKey)
  const { data: platformAdmin, error: paErr } = await adminClient
    .from('platform_admins')
    .select('user_id, role, is_active')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .eq('role', 'super_admin')
    .maybeSingle()

  if (paErr || !platformAdmin) {
    return jsonResponse(
      { error: 'Forbidden: Platform Owner Super Admin authorization required.' },
      403
    )
  }

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400)
  }

  const action = String(body.action ?? '')

  try {
    // ------------------------------------------------------------------------
    // 1. VERIFY ACCESS
    // ------------------------------------------------------------------------
    if (action === 'verify_access') {
      return jsonResponse({
        authorized: true,
        admin: {
          id: user.id,
          email: user.email,
          role: platformAdmin.role,
        },
      })
    }

    // ------------------------------------------------------------------------
    // 2. PLATFORM OVERVIEW (Real Database Aggregations & Trends)
    // ------------------------------------------------------------------------
    if (action === 'get_overview') {
      const now = new Date()
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400 * 1000).toISOString()
      const fourteenDaysAgo = new Date(now.getTime() - 14 * 86400 * 1000).toISOString()

      const [
        totalUsersRes,
        newUsersRes,
        suspendedUsersRes,
        workspacesRes,
        projectsRes,
        tasksRes,
        recentActivityRes,
        securityEventsRes,
        userTrendRes,
        wsTrendRes,
        projTrendRes,
      ] = await Promise.all([
        adminClient.from('profiles').select('id', { count: 'exact', head: true }),
        adminClient
          .from('profiles')
          .select('id', { count: 'exact', head: true })
          .gte('created_at', thirtyDaysAgo),
        adminClient
          .from('profiles')
          .select('id', { count: 'exact', head: true })
          .eq('account_status', 'suspended'),
        adminClient.from('workspaces').select('id, status'),
        adminClient.from('projects').select('id, status'),
        adminClient.from('tasks').select('id, status'),
        adminClient
          .from('activity_logs')
          .select('id, action, entity_type, entity_title, created_at, workspace:workspace_id(name), user:user_id(full_name, username)')
          .order('created_at', { ascending: false })
          .limit(10),
        adminClient
          .from('auth_security_events')
          .select('id, event_type, severity, endpoint, created_at')
          .order('created_at', { ascending: false })
          .limit(100),
        adminClient.from('profiles').select('created_at').gte('created_at', fourteenDaysAgo),
        adminClient.from('workspaces').select('created_at').gte('created_at', fourteenDaysAgo),
        adminClient.from('projects').select('created_at').gte('created_at', fourteenDaysAgo),
      ])

      // Active users & real total registered users from auth.users via admin API
      let activeUsers = 0
      let authTotalUsers = totalUsersRes.count ?? 0
      let authNewUsers = newUsersRes.count ?? 0
      const { data: authList } = await adminClient.auth.admin.listUsers({ page: 1, perPage: 1000 })
      if (authList?.users) {
        authTotalUsers = authList.users.length
        authNewUsers = authList.users.filter(
          (u) => u.created_at && u.created_at >= thirtyDaysAgo
        ).length
        activeUsers = authList.users.filter(
          (u) => u.last_sign_in_at && u.last_sign_in_at >= thirtyDaysAgo
        ).length
      }

      const workspaces = workspacesRes.data || []
      const projects = projectsRes.data || []
      const tasks = tasksRes.data || []
      const completedTasks = tasks.filter((t) => t.status === 'completed' || t.status === 'done').length
      const pendingTasks = tasks.length - completedTasks
      const secEvents = securityEventsRes.data || []

      const secSummary = secEvents.reduce<Record<string, number>>((acc, ev) => {
        acc[ev.event_type] = (acc[ev.event_type] || 0) + 1
        return acc
      }, {})

      return jsonResponse({
        stats: {
          totalUsers: authTotalUsers,
          activeUsers,
          newUsers: authNewUsers,
          suspendedUsers: suspendedUsersRes.count ?? 0,
          totalWorkspaces: workspaces.length,
          suspendedWorkspaces: workspaces.filter((w) => w.status === 'suspended').length,
          totalProjects: projects.length,
          totalTasks: tasks.length,
          completedTasks,
          pendingTasks,
          securityEventsCount: secEvents.length,
        },
        trends: {
          users: buildDailyTrend((userTrendRes.data || []).map((r) => r.created_at)),
          workspaces: buildDailyTrend((wsTrendRes.data || []).map((r) => r.created_at)),
          projects: buildDailyTrend((projTrendRes.data || []).map((r) => r.created_at)),
        },
        recentActivity: recentActivityRes.data || [],
        securitySummary: Object.entries(secSummary).map(([eventType, count]) => ({
          eventType,
          count,
        })),
      })
    }

    // ------------------------------------------------------------------------
    // 3. USER MANAGEMENT (Paginated, Searchable, Filterable)
    // ------------------------------------------------------------------------
    if (action === 'list_users') {
      const page = Math.max(1, Number(body.page || 1))
      const pageSize = Math.min(50, Math.max(5, Number(body.pageSize || 15)))
      const search = String(body.search || '').trim().toLowerCase()
      const statusFilter = String(body.status || 'all')
      const verifiedFilter = String(body.verified || 'all')

      const [authListRes, profilesRes, wsMembersRes, projMembersRes] = await Promise.all([
        adminClient.auth.admin.listUsers({ page: 1, perPage: 1000 }),
        adminClient
          .from('profiles')
          .select('id, full_name, username, avatar_url, job_title, account_status, suspended_at, created_at'),
        adminClient.from('workspace_members').select('user_id'),
        adminClient.from('project_members').select('user_id'),
      ])

      if (authListRes.error) {
        return jsonResponse({ error: 'Failed to query platform auth users.' }, 500)
      }

      const profileMap = new Map<string, Record<string, unknown>>()
      for (const p of profilesRes.data || []) {
        profileMap.set(p.id, p)
      }

      const wsCountMap = new Map<string, number>()
      for (const row of wsMembersRes.data || []) {
        wsCountMap.set(row.user_id, (wsCountMap.get(row.user_id) || 0) + 1)
      }
      const projCountMap = new Map<string, number>()
      for (const row of projMembersRes.data || []) {
        projCountMap.set(row.user_id, (projCountMap.get(row.user_id) || 0) + 1)
      }

      let users = (authListRes.data?.users || []).map((u) => {
        const p = profileMap.get(u.id) || {}
        const email = u.email || ''
        const metaName = typeof u.user_metadata?.full_name === 'string' ? u.user_metadata.full_name : ''
        const metaJob = typeof u.user_metadata?.job_title === 'string' ? u.user_metadata.job_title : ''
        const fallbackName = email ? email.split('@')[0] : 'User'

        return {
          id: u.id,
          full_name: String(p.full_name || metaName || fallbackName),
          username: String(p.username || fallbackName),
          avatar_url: String(p.avatar_url || ''),
          job_title: String(p.job_title || metaJob || ''),
          email,
          email_verified: Boolean(u.email_confirmed_at),
          last_sign_in_at: u.last_sign_in_at || null,
          account_status: String(p.account_status || 'active'),
          suspended_at: (p.suspended_at as string | null) || null,
          created_at: String(p.created_at || u.created_at),
          workspaces_count: wsCountMap.get(u.id) || 0,
          projects_count: projCountMap.get(u.id) || 0,
        }
      })

      if (statusFilter === 'active' || statusFilter === 'suspended') {
        users = users.filter((u) => u.account_status === statusFilter)
      }

      if (verifiedFilter === 'verified') {
        users = users.filter((u) => u.email_verified)
      } else if (verifiedFilter === 'unverified') {
        users = users.filter((u) => !u.email_verified)
      }

      if (search) {
        users = users.filter(
          (u) =>
            u.full_name.toLowerCase().includes(search) ||
            u.username.toLowerCase().includes(search) ||
            u.email.toLowerCase().includes(search)
        )
      }

      users.sort((a, b) => {
        const aTime = new Date(a.last_sign_in_at || a.created_at).getTime()
        const bTime = new Date(b.last_sign_in_at || b.created_at).getTime()
        return bTime - aTime
      })

      const total = users.length
      const from = (page - 1) * pageSize
      const pagedUsers = users.slice(from, from + pageSize)

      return jsonResponse({
        users: pagedUsers,
        pagination: { page, pageSize, total },
      })
    }

    if (action === 'get_user_details') {
      const targetUserId = String(body.userId || '')
      if (!targetUserId) return jsonResponse({ error: 'User ID required.' }, 400)

      const [profRes, authRes, wsRes, projRes] = await Promise.all([
        adminClient
          .from('profiles')
          .select('id, full_name, username, avatar_url, bio, job_title, account_status, suspended_at, suspended_reason, created_at')
          .eq('id', targetUserId)
          .maybeSingle(),
        adminClient.auth.admin.getUserById(targetUserId),
        adminClient
          .from('workspace_members')
          .select('role, created_at, workspace:workspace_id(id, name, slug, status)')
          .eq('user_id', targetUserId),
        adminClient
          .from('project_members')
          .select('role, project:project_id(id, name, key, status)')
          .eq('user_id', targetUserId),
      ])

      const authUser = authRes.data?.user
      if (!authUser && !profRes.data) {
        return jsonResponse({ error: 'User not found.' }, 404)
      }

      const prof = profRes.data || {}
      const email = authUser?.email || ''
      const metaName = typeof authUser?.user_metadata?.full_name === 'string' ? authUser.user_metadata.full_name : ''
      const metaJob = typeof authUser?.user_metadata?.job_title === 'string' ? authUser.user_metadata.job_title : ''
      const fallbackName = email ? email.split('@')[0] : 'User'

      let securityEvents: unknown[] = []
      if (email) {
        const accountHash = await hashAccountEmail(email, salt)
        const { data: secRows } = await adminClient
          .from('auth_security_events')
          .select('id, event_type, endpoint, severity, created_at')
          .eq('account_hash', accountHash)
          .order('created_at', { ascending: false })
          .limit(20)
        securityEvents = secRows || []
      }

      return jsonResponse({
        user: {
          id: targetUserId,
          full_name: prof.full_name || metaName || fallbackName,
          username: prof.username || fallbackName,
          avatar_url: prof.avatar_url || '',
          bio: prof.bio || '',
          job_title: prof.job_title || metaJob || '',
          account_status: prof.account_status || 'active',
          suspended_at: prof.suspended_at || null,
          suspended_reason: prof.suspended_reason || null,
          created_at: prof.created_at || authUser?.created_at || new Date().toISOString(),
          email,
          email_verified: Boolean(authUser?.email_confirmed_at),
          last_sign_in_at: authUser?.last_sign_in_at || null,
        },
        workspaces: wsRes.data || [],
        projects: projRes.data || [],
        securityEvents,
      })
    }

    if (action === 'toggle_user_suspension') {
      const targetUserId = String(body.userId || '')
      const suspend = Boolean(body.suspend)
      const reason = String(body.reason || '').trim().slice(0, 300)

      if (!targetUserId) return jsonResponse({ error: 'User ID required.' }, 400)
      if (targetUserId === user.id) {
        return jsonResponse({ error: 'You cannot suspend your own Super Admin account.' }, 400)
      }

      // Update Supabase Auth ban_duration ('876000h' ~ 100 years, or 'none' to reactivate)
      await adminClient.auth.admin.updateUserById(targetUserId, {
        ban_duration: suspend ? '876000h' : 'none',
      })

      const { data: updated, error: updErr } = await adminClient
        .from('profiles')
        .update({
          account_status: suspend ? 'suspended' : 'active',
          suspended_at: suspend ? new Date().toISOString() : null,
          suspended_reason: suspend ? reason || 'Suspended by Platform Owner' : null,
        })
        .eq('id', targetUserId)
        .select('id, full_name, account_status')
        .maybeSingle()

      if (updErr) {
        return jsonResponse({ error: 'Failed to update user account status.' }, 500)
      }

      await adminClient.from('platform_audit_logs').insert({
        admin_user_id: user.id,
        action: suspend ? 'user_suspended' : 'user_reactivated',
        target_type: 'user',
        target_id: targetUserId,
        target_label: updated?.full_name || targetUserId,
        metadata: { reason: reason || null },
      })

      return jsonResponse({ success: true, user: updated })
    }

    // ------------------------------------------------------------------------
    // 4. WORKSPACE MANAGEMENT
    // ------------------------------------------------------------------------
    if (action === 'list_workspaces') {
      const page = Math.max(1, Number(body.page || 1))
      const pageSize = Math.min(50, Math.max(5, Number(body.pageSize || 15)))
      const search = String(body.search || '').trim()
      const statusFilter = String(body.status || 'all')

      let query = adminClient
        .from('workspaces')
        .select('id, name, slug, status, plan, created_at, owner:owner_id(id, full_name, username)', {
          count: 'exact',
        })
        .order('created_at', { ascending: false })

      if (statusFilter === 'active' || statusFilter === 'suspended') {
        query = query.eq('status', statusFilter)
      }
      if (search) {
        query = query.or(`name.ilike.%${search}%,slug.ilike.%${search}%`)
      }

      const from = (page - 1) * pageSize
      const to = from + pageSize - 1
      const { data: workspaces, count, error } = await query.range(from, to)

      if (error) {
        return jsonResponse({ error: 'Failed to query workspaces.' }, 500)
      }

      const wsIds = (workspaces || []).map((w) => w.id)
      const [memRes, projRes] = await Promise.all([
        wsIds.length > 0
          ? adminClient.from('workspace_members').select('workspace_id').in('workspace_id', wsIds)
          : Promise.resolve({ data: [] }),
        wsIds.length > 0
          ? adminClient.from('projects').select('workspace_id').in('workspace_id', wsIds)
          : Promise.resolve({ data: [] }),
      ])

      const memCount = new Map<string, number>()
      for (const m of memRes.data || []) {
        memCount.set(m.workspace_id, (memCount.get(m.workspace_id) || 0) + 1)
      }
      const projCount = new Map<string, number>()
      for (const p of projRes.data || []) {
        projCount.set(p.workspace_id, (projCount.get(p.workspace_id) || 0) + 1)
      }

      return jsonResponse({
        workspaces: (workspaces || []).map((w) => ({
          ...w,
          members_count: memCount.get(w.id) || 0,
          projects_count: projCount.get(w.id) || 0,
        })),
        pagination: { page, pageSize, total: count ?? 0 },
      })
    }

    if (action === 'get_workspace_details') {
      const workspaceId = String(body.workspaceId || '')
      if (!workspaceId) return jsonResponse({ error: 'Workspace ID required.' }, 400)

      const [wsRes, memRes, actRes] = await Promise.all([
        adminClient
          .from('workspaces')
          .select('id, name, slug, status, suspended_at, suspended_reason, plan, created_at, owner:owner_id(id, full_name, username)')
          .eq('id', workspaceId)
          .single(),
        adminClient
          .from('workspace_members')
          .select('role, created_at, profile:user_id(id, full_name, username, avatar_url)')
          .eq('workspace_id', workspaceId),
        adminClient
          .from('activity_logs')
          .select('id, action, entity_type, entity_title, created_at, user:user_id(full_name)')
          .eq('workspace_id', workspaceId)
          .order('created_at', { ascending: false })
          .limit(20),
      ])

      if (wsRes.error || !wsRes.data) {
        return jsonResponse({ error: 'Workspace not found.' }, 404)
      }

      return jsonResponse({
        workspace: wsRes.data,
        members: memRes.data || [],
        activity: actRes.data || [],
      })
    }

    if (action === 'toggle_workspace_suspension') {
      const workspaceId = String(body.workspaceId || '')
      const suspend = Boolean(body.suspend)
      const reason = String(body.reason || '').trim().slice(0, 300)
      if (!workspaceId) return jsonResponse({ error: 'Workspace ID required.' }, 400)

      const { data: updated, error } = await adminClient
        .from('workspaces')
        .update({
          status: suspend ? 'suspended' : 'active',
          suspended_at: suspend ? new Date().toISOString() : null,
          suspended_reason: suspend ? reason || 'Suspended by Platform Owner' : null,
        })
        .eq('id', workspaceId)
        .select('id, name, status')
        .single()

      if (error) {
        return jsonResponse({ error: 'Failed to update workspace status.' }, 500)
      }

      await adminClient.from('platform_audit_logs').insert({
        admin_user_id: user.id,
        action: suspend ? 'workspace_suspended' : 'workspace_restored',
        target_type: 'workspace',
        target_id: workspaceId,
        target_label: updated?.name || workspaceId,
        metadata: { reason: reason || null },
      })

      return jsonResponse({ success: true, workspace: updated })
    }

    // ------------------------------------------------------------------------
    // 5. PROJECT MANAGEMENT
    // ------------------------------------------------------------------------
    if (action === 'list_projects') {
      const page = Math.max(1, Number(body.page || 1))
      const pageSize = Math.min(50, Math.max(5, Number(body.pageSize || 15)))
      const search = String(body.search || '').trim()
      const statusFilter = String(body.status || 'all')

      let query = adminClient
        .from('projects')
        .select(
          'id, name, key, status, created_at, workspace:workspace_id(id, name), creator:created_by(id, full_name)',
          { count: 'exact' }
        )
        .order('created_at', { ascending: false })

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter)
      }
      if (search) {
        query = query.or(`name.ilike.%${search}%,key.ilike.%${search}%`)
      }

      const from = (page - 1) * pageSize
      const to = from + pageSize - 1
      const { data: projects, count, error } = await query.range(from, to)

      if (error) {
        return jsonResponse({ error: 'Failed to query projects.' }, 500)
      }

      const projIds = (projects || []).map((p) => p.id)
      const [pmRes, tasksRes] = await Promise.all([
        projIds.length > 0
          ? adminClient.from('project_members').select('project_id').in('project_id', projIds)
          : Promise.resolve({ data: [] }),
        projIds.length > 0
          ? adminClient.from('tasks').select('project_id, status').in('project_id', projIds)
          : Promise.resolve({ data: [] }),
      ])

      const memberCounts = new Map<string, number>()
      for (const m of pmRes.data || []) {
        memberCounts.set(m.project_id, (memberCounts.get(m.project_id) || 0) + 1)
      }
      const taskStats = new Map<string, { total: number; completed: number }>()
      for (const t of tasksRes.data || []) {
        const curr = taskStats.get(t.project_id) || { total: 0, completed: 0 }
        curr.total++
        if (t.status === 'completed' || t.status === 'done') curr.completed++
        taskStats.set(t.project_id, curr)
      }

      return jsonResponse({
        projects: (projects || []).map((p) => {
          const ts = taskStats.get(p.id) || { total: 0, completed: 0 }
          return {
            ...p,
            members_count: memberCounts.get(p.id) || 0,
            tasks_count: ts.total,
            completion_rate: ts.total > 0 ? Math.round((ts.completed / ts.total) * 100) : 0,
          }
        }),
        pagination: { page, pageSize, total: count ?? 0 },
      })
    }

    // ------------------------------------------------------------------------
    // 6. PLATFORM ACTIVITY MONITORING
    // ------------------------------------------------------------------------
    if (action === 'list_activity') {
      const page = Math.max(1, Number(body.page || 1))
      const pageSize = Math.min(50, Math.max(10, Number(body.pageSize || 20)))
      const actionFilter = String(body.activityType || 'all')

      let query = adminClient
        .from('activity_logs')
        .select(
          'id, action, entity_type, entity_title, created_at, workspace:workspace_id(id, name), user:user_id(id, full_name, username)',
          { count: 'exact' }
        )
        .order('created_at', { ascending: false })

      if (actionFilter !== 'all') {
        query = query.eq('action', actionFilter)
      }

      const from = (page - 1) * pageSize
      const to = from + pageSize - 1
      const { data: logs, count, error } = await query.range(from, to)

      if (error) {
        return jsonResponse({ error: 'Failed to load platform activity.' }, 500)
      }

      return jsonResponse({
        activities: logs || [],
        pagination: { page, pageSize, total: count ?? 0 },
      })
    }

    // ------------------------------------------------------------------------
    // 7. SECURITY MONITORING
    // ------------------------------------------------------------------------
    if (action === 'list_security_events') {
      const page = Math.max(1, Number(body.page || 1))
      const pageSize = Math.min(50, Math.max(10, Number(body.pageSize || 20)))
      const eventType = String(body.eventType || 'all')
      const severity = String(body.severity || 'all')

      let query = adminClient
        .from('auth_security_events')
        .select('id, event_type, endpoint, account_hash, severity, metadata, created_at', {
          count: 'exact',
        })
        .order('created_at', { ascending: false })

      if (eventType !== 'all') query = query.eq('event_type', eventType)
      if (severity !== 'all') query = query.eq('severity', severity)

      const from = (page - 1) * pageSize
      const to = from + pageSize - 1
      const [eventsRes, activeBlocksRes, adminAuditRes] = await Promise.all([
        query.range(from, to),
        adminClient
          .from('auth_rate_limits')
          .select('id, scope_type, endpoint, failed_count, blocked_until, captcha_required')
          .gt('blocked_until', new Date().toISOString())
          .limit(20),
        adminClient
          .from('platform_audit_logs')
          .select('id, action, target_type, target_label, created_at')
          .order('created_at', { ascending: false })
          .limit(15),
      ])

      return jsonResponse({
        events: (eventsRes.data || []).map((e) => ({
          ...e,
          account_hash_prefix: e.account_hash ? `${e.account_hash.slice(0, 10)}…` : null,
        })),
        activeBlocks: activeBlocksRes.data || [],
        adminAuditLogs: adminAuditRes.data || [],
        pagination: { page, pageSize, total: eventsRes.count ?? 0 },
      })
    }

    // ------------------------------------------------------------------------
    // 8. PLATFORM SETTINGS
    // ------------------------------------------------------------------------
    if (action === 'get_settings') {
      const { data, error } = await adminClient
        .from('platform_settings')
        .select('*')
        .eq('id', 'global')
        .single()

      if (error) return jsonResponse({ error: 'Failed to load platform settings.' }, 500)
      return jsonResponse({ settings: data, adminEmail: user.email })
    }

    if (action === 'update_settings') {
      const updates = {
        platform_name: String(body.platform_name || 'CollabSpace').trim().slice(0, 60),
        registration_enabled: Boolean(body.registration_enabled),
        maintenance_mode: Boolean(body.maintenance_mode),
        maintenance_message: String(body.maintenance_message || '').trim().slice(0, 240),
        require_email_verification: Boolean(body.require_email_verification),
        max_login_failures: Math.min(20, Math.max(3, Number(body.max_login_failures || 5))),
        rate_limit_window_seconds: Math.min(
          3600,
          Math.max(60, Number(body.rate_limit_window_seconds || 900))
        ),
        updated_by: user.id,
        updated_at: new Date().toISOString(),
      }

      const { data, error } = await adminClient
        .from('platform_settings')
        .update(updates)
        .eq('id', 'global')
        .select('*')
        .single()

      if (error) return jsonResponse({ error: 'Failed to update platform settings.' }, 500)

      await adminClient.from('platform_audit_logs').insert({
        admin_user_id: user.id,
        action: 'platform_settings_updated',
        target_type: 'settings',
        target_id: 'global',
        target_label: updates.platform_name,
        metadata: {
          registration_enabled: updates.registration_enabled,
          maintenance_mode: updates.maintenance_mode,
          max_login_failures: updates.max_login_failures,
        },
      })

      return jsonResponse({ success: true, settings: data })
    }

    return jsonResponse({ error: 'Unsupported administrative action.' }, 400)
  } catch {
    return jsonResponse({ error: 'Unable to process administrative request.' }, 500)
  }
})
