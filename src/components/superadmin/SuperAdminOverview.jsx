import React from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Users,
  UserCheck,
  UserPlus,
  UserX,
  Building2,
  FolderKanban,
  CheckSquare,
  ShieldAlert,
  RefreshCw,
  Activity,
} from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  CartesianGrid,
} from 'recharts'
import { fetchPlatformOverview } from '@/services/superAdmin'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Badge, Button, Skeleton, EmptyState, ErrorState } from '@/components/ui'

export function SuperAdminOverview() {
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['super-admin', 'overview'],
    queryFn: fetchPlatformOverview,
    staleTime: 30 * 1000,
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i} className="p-5 space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-3 w-32" />
            </Card>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i} className="p-5">
              <Skeleton className="h-44 w-full" />
            </Card>
          ))}
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <ErrorState
        title="Failed to load platform overview"
        message={error?.message || 'Unable to fetch platform-wide statistics.'}
        onRetry={() => refetch()}
      />
    )
  }

  const stats = data?.stats || {}
  const trends = data?.trends || { users: [], workspaces: [], projects: [] }
  const recentActivity = data?.recentActivity || []
  const securitySummary = data?.securitySummary || []

  const kpiCards = [
    { label: 'Total Registered Users', value: stats.totalUsers ?? 0, icon: Users, sub: `${stats.newUsers ?? 0} new in 30d` },
    { label: 'Active Users (30d)', value: stats.activeUsers ?? 0, icon: UserCheck, sub: 'Signed in last 30 days' },
    { label: 'Suspended Users', value: stats.suspendedUsers ?? 0, icon: UserX, sub: 'Temporarily restricted' },
    { label: 'Total Workspaces', value: stats.totalWorkspaces ?? 0, icon: Building2, sub: `${stats.suspendedWorkspaces ?? 0} suspended` },
    { label: 'Total Projects', value: stats.totalProjects ?? 0, icon: FolderKanban, sub: 'Across all workspaces' },
    { label: 'Total Tasks', value: stats.totalTasks ?? 0, icon: CheckSquare, sub: `${stats.completedTasks ?? 0} completed • ${stats.pendingTasks ?? 0} pending` },
    { label: 'New Users (30d)', value: stats.newUsers ?? 0, icon: UserPlus, sub: 'Recent registrations' },
    { label: 'Security Events', value: stats.securityEventsCount ?? 0, icon: ShieldAlert, sub: 'Logged auth events' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-foreground">Platform Overview</h2>
          <p className="text-xs text-muted-foreground">
            Live aggregated metrics across all CollabSpace users, workspaces, and security logs.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching} leftIcon={RefreshCw}>
          {isFetching ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon
          return (
            <Card key={kpi.label} className="border-border/80">
              <CardContent className="p-4 space-y-2">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-xs font-medium">{kpi.label}</span>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="text-2xl font-bold text-foreground tabular-nums">{kpi.value}</div>
                <p className="text-[11px] text-muted-foreground">{kpi.sub}</p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* 14-Day Creation Trends */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {[
          { title: 'User Registrations (14d)', data: trends.users, color: '#18181B' },
          { title: 'Workspaces Created (14d)', data: trends.workspaces, color: '#7C3AED' },
          { title: 'Projects Created (14d)', data: trends.projects, color: '#059669' },
        ].map((chart) => (
          <Card key={chart.title} className="border-border/80">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">{chart.title}</CardTitle>
              <CardDescription className="text-[11px]">Daily records from PostgreSQL</CardDescription>
            </CardHeader>
            <CardContent className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chart.data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2DFD3" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(5)} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} width={24} />
                  <RechartsTooltip />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke={chart.color}
                    fill={chart.color}
                    fillOpacity={0.12}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Bottom Grid: Recent Activity + Security Event Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="border-border/80">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Recent Platform Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentActivity.length === 0 ? (
              <EmptyState title="No recent activity" description="No platform events have been recorded yet." />
            ) : (
              <div className="divide-y divide-border/60">
                {recentActivity.map((act) => (
                  <div key={act.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium text-foreground truncate">
                        {act.user?.full_name || 'User'}{' '}
                        <span className="text-muted-foreground font-normal">
                          ({act.action} {act.entity_type})
                        </span>
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {act.workspace?.name || 'Workspace'} • {act.entity_title || 'Record'}
                      </p>
                    </div>
                    <span className="text-[10px] text-muted-foreground shrink-0">
                      {new Date(act.created_at).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/80">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <ShieldAlert className="h-4 w-4" />
              Security Event Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            {securitySummary.length === 0 ? (
              <EmptyState title="No security events" description="Zero authentication abuse or rate-limit events logged." />
            ) : (
              <div className="space-y-2.5">
                {securitySummary.map((item) => (
                  <div
                    key={item.eventType}
                    className="flex items-center justify-between p-2.5 rounded-lg border border-border/60 bg-muted/30 text-xs"
                  >
                    <span className="font-mono font-medium text-foreground">{item.eventType}</span>
                    <Badge variant="secondary">{item.count}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
