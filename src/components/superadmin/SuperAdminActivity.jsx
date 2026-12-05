import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Activity, ChevronLeft, ChevronRight } from 'lucide-react'
import { fetchPlatformActivity } from '@/services/superAdmin'
import { Card, Button, Badge, Skeleton, EmptyState, ErrorState } from '@/components/ui'

export function SuperAdminActivity() {
  const [page, setPage] = useState(1)
  const [activityType, setActivityType] = useState('all')

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['super-admin', 'activity', page, activityType],
    queryFn: () => fetchPlatformActivity({ page, pageSize: 20, activityType }),
    keepPreviousData: true,
  })

  const activities = data?.activities || []
  const pagination = data?.pagination || { page: 1, pageSize: 20, total: 0 }
  const totalPages = Math.max(1, Math.ceil(pagination.total / pagination.pageSize))

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-foreground">Platform Activity</h2>
          <p className="text-xs text-muted-foreground">
            Actual recorded events across registrations, logins, workspaces, projects, and tasks.
          </p>
        </div>
        <select
          value={activityType}
          onChange={(e) => {
            setActivityType(e.target.value)
            setPage(1)
          }}
          className="text-xs bg-card border border-border rounded-lg px-2.5 py-2"
        >
          <option value="all">All Event Types</option>
          <option value="signup">New Registrations</option>
          <option value="login">User Logins</option>
          <option value="created">Creations</option>
          <option value="status_changed">Status Changes</option>
          <option value="role_changed">Role Changes</option>
          <option value="invited">Invitations</option>
        </select>
      </div>

      {isLoading ? (
        <Card className="p-4 space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </Card>
      ) : isError ? (
        <ErrorState title="Failed to load activity" message={error?.message} onRetry={() => refetch()} />
      ) : activities.length === 0 ? (
        <EmptyState title="No platform activity" description="No recorded events match the selected filter." />
      ) : (
        <Card className="border-border/80 overflow-hidden">
          <div className="divide-y divide-border/60">
            {activities.map((act) => (
              <div key={act.id} className="p-3.5 flex items-center justify-between gap-4 text-xs hover:bg-muted/20">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-8 w-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
                    <Activity className="h-4 w-4 text-foreground" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground truncate">
                      {act.user?.full_name || 'User'}{' '}
                      <span className="font-normal text-muted-foreground">
                        performed <strong className="text-foreground">{act.action}</strong> on {act.entity_type}
                      </span>
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {act.workspace?.name || 'Platform'} • {act.entity_title || 'Record'}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0 space-y-1">
                  <Badge variant="outline">{act.action}</Badge>
                  <p className="text-[10px] text-muted-foreground">
                    {new Date(act.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-muted/20 text-xs">
            <span className="text-muted-foreground">
              Page {pagination.page} of {totalPages} ({pagination.total} events)
            </span>
            <div className="flex items-center gap-2">
              <Button size="xs" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} leftIcon={ChevronLeft}>
                Prev
              </Button>
              <Button size="xs" variant="outline" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} rightIcon={ChevronRight}>
                Next
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  )
}
