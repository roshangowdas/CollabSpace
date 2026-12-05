import fs from 'fs'
import path from 'path'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  verifySuperAdminAccess,
  fetchPlatformOverview,
  fetchPlatformUsers,
  togglePlatformUserSuspension,
  togglePlatformWorkspaceSuspension,
  updatePlatformSettings,
  SuperAdminError,
} from '@/services/superAdmin'
import { supabase } from '@/integrations/supabase'

function mockSuperAdminApi(impl) {
  const invokeMock = vi.fn(impl)
  vi.spyOn(supabase, 'functions', 'get').mockReturnValue({ invoke: invokeMock })
  return invokeMock
}

describe('Platform Owner Super Admin Dashboard & Security Suite', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('rejects non-Super-Admin users (e.g. Workspace Owners/Admins) with 403 SuperAdminError', async () => {
    mockSuperAdminApi(async () => ({
      data: null,
      error: {
        message: 'Edge Function returned a non-2xx status code',
        context: {
          status: 403,
          json: async () => ({
            error: 'Forbidden: Platform Owner Super Admin authorization required.',
          }),
        },
      },
    }))

    try {
      await verifySuperAdminAccess()
      expect.unreachable('Should have thrown 403 SuperAdminError')
    } catch (err) {
      expect(err).toBeInstanceOf(SuperAdminError)
      expect(err.status).toBe(403)
      expect(err.message).toContain('Platform Owner Super Admin authorization required')
    }
  })

  it('verifies authorized Super Admin via server-side platform_admins check', async () => {
    const spy = mockSuperAdminApi(async () => ({
      data: {
        authorized: true,
        admin: { id: 'owner-uuid', email: 'owner@collabspace.dev', role: 'super_admin' },
      },
      error: null,
    }))

    const res = await verifySuperAdminAccess()
    expect(spy).toHaveBeenCalledWith('super-admin-api', { body: { action: 'verify_access' } })
    expect(res.authorized).toBe(true)
    expect(res.admin.role).toBe('super_admin')
  })

  it('fetches paginated platform users and overview stats from super-admin-api', async () => {
    mockSuperAdminApi(async (_fn, { body }) => {
      if (body.action === 'get_overview') {
        return {
          data: {
            stats: { totalUsers: 42, activeUsers: 19, totalWorkspaces: 12, totalProjects: 25 },
            trends: { users: [], workspaces: [], projects: [] },
            recentActivity: [],
            securitySummary: [],
          },
          error: null,
        }
      }
      if (body.action === 'list_users') {
        return {
          data: {
            users: [{ id: 'u-1', full_name: 'Alice', account_status: 'active' }],
            pagination: { page: 2, pageSize: 15, total: 42 },
          },
          error: null,
        }
      }
      return { data: {}, error: null }
    })

    const overview = await fetchPlatformOverview()
    expect(overview.stats.totalUsers).toBe(42)

    const usersPage = await fetchPlatformUsers({ page: 2, search: 'ali', status: 'active' })
    expect(usersPage.users).toHaveLength(1)
    expect(usersPage.pagination.page).toBe(2)
  })

  it('dispatches user suspension, workspace suspension, and settings updates to server API', async () => {
    const spy = mockSuperAdminApi(async () => ({
      data: { success: true },
      error: null,
    }))

    await togglePlatformUserSuspension({ userId: 'u-99', suspend: true, reason: 'Abuse' })
    expect(spy).toHaveBeenCalledWith('super-admin-api', {
      body: { action: 'toggle_user_suspension', userId: 'u-99', suspend: true, reason: 'Abuse' },
    })

    await togglePlatformWorkspaceSuspension({ workspaceId: 'ws-99', suspend: true, reason: 'Policy' })
    expect(spy).toHaveBeenCalledWith('super-admin-api', {
      body: { action: 'toggle_workspace_suspension', workspaceId: 'ws-99', suspend: true, reason: 'Policy' },
    })

    await updatePlatformSettings({ platform_name: 'CollabSpace', registration_enabled: false })
    expect(spy).toHaveBeenCalledWith('super-admin-api', {
      body: { action: 'update_settings', platform_name: 'CollabSpace', registration_enabled: false },
    })
  })

  it('enforces strict RLS on platform_admins, platform_settings, and platform_audit_logs and avoids hardcoded emails in frontend', () => {
    const migrationSql = fs
      .readFileSync(
        path.resolve(process.cwd(), 'supabase/migrations/20240121000000_platform_super_admin.sql'),
        'utf-8'
      )
      .toLowerCase()

    expect(migrationSql).toContain('alter table public.platform_admins enable row level security')
    expect(migrationSql).toContain('alter table public.platform_settings enable row level security')
    expect(migrationSql).toContain('alter table public.platform_audit_logs enable row level security')
    expect(migrationSql).toContain('revoke insert, update, delete on public.platform_admins from anon, authenticated')

    const superAdminPageSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/pages/SuperAdminPage.jsx'),
      'utf-8'
    )
    const superAdminSvcSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/services/superAdmin.js'),
      'utf-8'
    )
    expect(superAdminPageSrc).not.toContain('0243roshan@gmail.com')
    expect(superAdminPageSrc).not.toContain('12345678')
    expect(superAdminSvcSrc).not.toContain('0243roshan@gmail.com')
  })
})
