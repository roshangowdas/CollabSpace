import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  getAdminWorkspaceMembers,
  getAdminWorkspaceActivities,
  getWorkspaceAdminOverview,
} from '@/services/admin'
import { logUserActivity } from '@/services/activity'
import { supabase } from '@/integrations/supabase'

describe('Super Admin Real-World User Directory & Activity Recording', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('fetches platform-wide registered and logged-in users for Super Admin even without workspaceId', async () => {
    const mockUsers = [
      {
        id: 'u-1',
        user_id: 'u-1',
        full_name: 'Priya Sharma',
        username: 'priya_s',
        email: 'priya@company.com',
        avatar_url: '',
        bio: 'Product Engineer',
        role: 'Owner',
        workspace_names: "Priya's Workspace",
        joined_at: '2026-12-01T10:00:00Z',
        last_sign_in_at: '2026-12-05T14:00:00Z',
      },
      {
        id: 'u-2',
        user_id: 'u-2',
        full_name: 'Rahul Verma',
        username: 'rahul_v',
        email: 'rahul@company.com',
        avatar_url: '',
        bio: '',
        role: 'Member',
        workspace_names: 'Engineering',
        joined_at: '2026-12-02T11:00:00Z',
        last_sign_in_at: '2026-12-05T14:30:00Z',
      },
    ]

    const rpcSpy = vi.spyOn(supabase, 'rpc').mockResolvedValue({
      data: mockUsers,
      error: null,
    })

    const members = await getAdminWorkspaceMembers(null, {
      id: 'admin-1',
      role: 'Owner',
      isSuperAdmin: true,
    })

    expect(rpcSpy).toHaveBeenCalledWith('get_platform_users_for_admin')
    expect(members).toHaveLength(2)
    expect(members[0].email).toBe('priya@company.com')
    expect(members[1].last_sign_in_at).toBe('2026-12-05T14:30:00Z')
  })

  it('fetches platform-wide login and activity logs for Super Admin', async () => {
    const mockActivities = [
      {
        id: 'act-1',
        workspace_id: 'ws-1',
        workspace_name: 'Engineering',
        user_id: 'u-2',
        action: 'login',
        entity_type: 'session',
        entity_id: 'u-2',
        entity_title: 'rahul@company.com',
        details: { method: 'password' },
        created_at: '2026-12-05T14:30:00Z',
        user_full_name: 'Rahul Verma',
        user_username: 'rahul_v',
        user_avatar_url: '',
      },
    ]

    const rpcSpy = vi.spyOn(supabase, 'rpc').mockResolvedValue({
      data: mockActivities,
      error: null,
    })

    const activities = await getAdminWorkspaceActivities(null, {
      id: 'admin-1',
      role: 'Owner',
      isSuperAdmin: true,
    })

    expect(rpcSpy).toHaveBeenCalledWith('get_platform_activities_for_admin', { p_limit: 100 })
    expect(activities).toHaveLength(1)
    expect(activities[0].action).toBe('login')
    expect(activities[0].user.full_name).toBe('Rahul Verma')
  })

  it('fetches platform overview statistics for Super Admin', async () => {
    vi.spyOn(supabase, 'rpc').mockResolvedValue({
      data: {
        totalMembers: 12,
        totalWorkspaces: 4,
        totalProjects: 8,
        activeProjects: 6,
        totalTasks: 42,
        completedTasks: 21,
        completionRate: 50,
      },
      error: null,
    })

    const overview = await getWorkspaceAdminOverview(null, {
      id: 'admin-1',
      role: 'Owner',
      isSuperAdmin: true,
    })

    expect(overview.totalMembers).toBe(12)
    expect(overview.totalTasks).toBe(42)
  })

  it('records user login activity via record_user_activity RPC safely', async () => {
    const rpcSpy = vi.spyOn(supabase, 'rpc').mockResolvedValue({
      data: 'log-uuid-123',
      error: null,
    })

    const logId = await logUserActivity({
      action: 'login',
      entityType: 'session',
      entityTitle: 'priya@company.com',
      details: { method: 'password' },
    })

    expect(rpcSpy).toHaveBeenCalledWith('record_user_activity', {
      p_workspace_id: null,
      p_action: 'login',
      p_entity_type: 'session',
      p_entity_id: null,
      p_entity_title: 'priya@company.com',
      p_details: { method: 'password' },
    })
    expect(logId).toBe('log-uuid-123')
  })
})
