import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { ShieldCheck, KeyRound, Lock, Users } from 'lucide-react'
import { supabase } from '@/integrations/supabase'
import { useAuth } from '@/hooks/useAuth'
import { fetchPlatformOverview } from '@/services/superAdmin'
import { Card, CardContent, Badge, Skeleton, ErrorState } from '@/components/ui'

export function SuperAdminRoles() {
  const { user } = useAuth()
  const {
    data: admins,
    isLoading: adminsLoading,
    isError: adminsError,
    error: adminsErrObj,
    refetch,
  } = useQuery({
    queryKey: ['super-admin', 'platform-admins'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('platform_admins')
        .select('user_id, role, is_active, created_at')
        .order('created_at', { ascending: true })
      if (error) throw error
      return data || []
    },
  })

  const { data: overview } = useQuery({
    queryKey: ['super-admin', 'overview'],
    queryFn: fetchPlatformOverview,
  })

  if (adminsLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    )
  }

  if (adminsError) {
    return (
      <ErrorState
        title="Unable to load platform access roles"
        message={adminsErrObj?.message || 'Could not query platform_admins.'}
        onRetry={() => refetch()}
      />
    )
  }

  const stats = overview?.stats || {}

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-foreground">Roles &amp; Permissions</h2>
        <p className="text-xs text-muted-foreground">
          Manage platform-level access, server-verified Super Admin privileges, and workspace RBAC boundaries.
        </p>
      </div>

      {/* Platform-Level Access Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-border/80">
          <CardContent className="p-4 flex items-start gap-3">
            <div className="h-9 w-9 rounded-lg bg-foreground text-background flex items-center justify-center shrink-0">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Platform Super Admins</p>
              <p className="text-xl font-bold tabular-nums">{(admins || []).length}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">Verified via `platform_admins`</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/80">
          <CardContent className="p-4 flex items-start gap-3">
            <div className="h-9 w-9 rounded-lg bg-muted flex items-center justify-center shrink-0">
              <Users className="h-4 w-4 text-foreground" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Registered Accounts</p>
              <p className="text-xl font-bold tabular-nums">{stats.totalUsers ?? 0}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">Isolated to workspace RBAC</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/80">
          <CardContent className="p-4 flex items-start gap-3">
            <div className="h-9 w-9 rounded-lg bg-muted flex items-center justify-center shrink-0">
              <Lock className="h-4 w-4 text-foreground" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Security Enforcement</p>
              <p className="text-sm font-bold mt-0.5">100% PostgreSQL RLS</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">Zero-trust server verification</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Verified Platform Admins Table */}
      <Card className="border-border/80 overflow-hidden">
        <div className="px-4 py-3 border-b border-border bg-muted/30 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-foreground" />
            <span className="text-xs font-semibold">Platform Super Admin Access Registry</span>
          </div>
          <Badge variant="secondary" className="text-[10px]">
            Server-Verified Only
          </Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/20 text-muted-foreground font-semibold">
                <th className="py-3 px-4">Account Email</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Scope</th>
                <th className="py-3 px-4">Provisioned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {(admins || []).map((admin) => (
                <tr key={admin.user_id} className="hover:bg-muted/20">
                  <td className="py-3 px-4 font-semibold text-foreground">
                    {admin.user_id === user?.id ? user?.email || admin.user_id : admin.user_id}
                  </td>
                  <td className="py-3 px-4">
                    <Badge variant="secondary">
                      {admin.role === 'super_admin' ? 'Super Admin' : admin.role}
                      {admin.is_active ? ' · Active' : ' · Inactive'}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-muted-foreground">
                    Platform Owner Console (`/admin` exclusive)
                  </td>
                  <td className="py-3 px-4 text-muted-foreground">
                    {new Date(admin.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
