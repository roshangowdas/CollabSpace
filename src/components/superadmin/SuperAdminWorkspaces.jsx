import React, { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Search, Eye, Ban, RotateCcw, ChevronLeft, ChevronRight, Users } from 'lucide-react'
import { toast } from 'sonner'
import {
  fetchPlatformWorkspaces,
  fetchPlatformWorkspaceDetails,
  togglePlatformWorkspaceSuspension,
} from '@/services/superAdmin'
import {
  Card,
  Button,
  Badge,
  Modal,
  ModalFooter,
  Skeleton,
  EmptyState,
  ErrorState,
} from '@/components/ui'

export function SuperAdminWorkspaces() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedWsId, setSelectedWsId] = useState(null)
  const [suspendTarget, setSuspendTarget] = useState(null)
  const [reason, setReason] = useState('')

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput)
      setPage(1)
    }, 350)
    return () => clearTimeout(t)
  }, [searchInput])

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['super-admin', 'workspaces', page, debouncedSearch, statusFilter],
    queryFn: () =>
      fetchPlatformWorkspaces({
        page,
        pageSize: 15,
        search: debouncedSearch,
        status: statusFilter,
      }),
    keepPreviousData: true,
  })

  const { data: wsDetails, isLoading: detailsLoading } = useQuery({
    queryKey: ['super-admin', 'workspace-details', selectedWsId],
    queryFn: () => fetchPlatformWorkspaceDetails(selectedWsId),
    enabled: Boolean(selectedWsId),
  })

  const suspendMutation = useMutation({
    mutationFn: togglePlatformWorkspaceSuspension,
    onSuccess: (_res, vars) => {
      toast.success(vars.suspend ? 'Workspace suspended' : 'Workspace restored')
      setSuspendTarget(null)
      setReason('')
      queryClient.invalidateQueries({ queryKey: ['super-admin', 'workspaces'] })
      queryClient.invalidateQueries({ queryKey: ['super-admin', 'overview'] })
    },
    onError: (err) => toast.error(err?.message || 'Failed to update workspace status'),
  })

  const workspaces = data?.workspaces || []
  const pagination = data?.pagination || { page: 1, pageSize: 15, total: 0 }
  const totalPages = Math.max(1, Math.ceil(pagination.total / pagination.pageSize))

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-foreground">Platform Workspaces</h2>
        <p className="text-xs text-muted-foreground">
          Inspect all tenant workspaces, ownership, membership counts, and operational status.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search workspaces by name or slug..."
            className="w-full text-xs bg-card border border-border rounded-lg pl-8 pr-3 py-2"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
          className="text-xs bg-card border border-border rounded-lg px-2.5 py-2"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      {isLoading ? (
        <Card className="p-4 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </Card>
      ) : isError ? (
        <ErrorState title="Failed to load workspaces" message={error?.message} onRetry={() => refetch()} />
      ) : workspaces.length === 0 ? (
        <EmptyState title="No workspaces found" description="No workspaces match your filters." />
      ) : (
        <Card className="border-border/80 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-muted-foreground font-semibold">
                  <th className="py-3 px-4">Workspace</th>
                  <th className="py-3 px-4">Owner</th>
                  <th className="py-3 px-4">Members</th>
                  <th className="py-3 px-4">Projects</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Created</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {workspaces.map((ws) => {
                  const isSuspended = ws.status === 'suspended'
                  return (
                    <tr key={ws.id} className="hover:bg-muted/20">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-foreground">{ws.name}</p>
                        <p className="text-[11px] text-muted-foreground font-mono">/{ws.slug}</p>
                      </td>
                      <td className="py-3 px-4">{ws.owner?.full_name || 'Owner'}</td>
                      <td className="py-3 px-4 tabular-nums">{ws.members_count}</td>
                      <td className="py-3 px-4 tabular-nums">{ws.projects_count}</td>
                      <td className="py-3 px-4">
                        <Badge variant={isSuspended ? 'destructive' : 'secondary'}>
                          {isSuspended ? 'Suspended' : 'Active'}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground">
                        {new Date(ws.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 text-right space-x-1.5">
                        <Button size="xs" variant="outline" leftIcon={Eye} onClick={() => setSelectedWsId(ws.id)}>
                          Inspect
                        </Button>
                        <Button
                          size="xs"
                          variant={isSuspended ? 'secondary' : 'destructive'}
                          leftIcon={isSuspended ? RotateCcw : Ban}
                          onClick={() => setSuspendTarget(ws)}
                        >
                          {isSuspended ? 'Restore' : 'Suspend'}
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-muted/20 text-xs">
            <span className="text-muted-foreground">
              Page {pagination.page} of {totalPages} ({pagination.total} workspaces)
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

      <Modal
        isOpen={Boolean(selectedWsId)}
        onClose={() => setSelectedWsId(null)}
        title="Workspace Inspection"
        size="lg"
      >
        {detailsLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : (
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-lg border border-border bg-muted/20">
              <p className="font-bold text-sm">{wsDetails?.workspace?.name}</p>
              <p className="text-muted-foreground font-mono">/{wsDetails?.workspace?.slug}</p>
            </div>
            <div>
              <h4 className="font-semibold mb-1.5 flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" /> Members ({wsDetails?.members?.length || 0})
              </h4>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {(wsDetails?.members || []).map((m, idx) => (
                  <div key={idx} className="flex justify-between p-2 rounded border border-border/60">
                    <span>{m.profile?.full_name || 'Member'}</span>
                    <Badge variant="outline">{m.role}</Badge>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h4 className="font-semibold mb-1.5">Recent Activity ({wsDetails?.activity?.length || 0})</h4>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {(wsDetails?.activity || []).map((a) => (
                  <div key={a.id} className="flex justify-between p-2 rounded border border-border/60">
                    <span>{a.user?.full_name || 'User'} • {a.action} {a.entity_type}</span>
                    <span className="text-muted-foreground">{new Date(a.created_at).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(suspendTarget)}
        onClose={() => setSuspendTarget(null)}
        title={suspendTarget?.status === 'suspended' ? 'Restore Workspace' : 'Suspend Workspace'}
        size="sm"
      >
        <div className="space-y-3 text-xs">
          <p className="text-muted-foreground">
            {suspendTarget?.status === 'suspended'
              ? `Restore access to workspace "${suspendTarget?.name}"?`
              : `Suspend workspace "${suspendTarget?.name}"?`}
          </p>
          {suspendTarget?.status !== 'suspended' && (
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Reason for suspension"
              className="w-full text-xs bg-background border border-border rounded-lg px-3 py-2"
            />
          )}
        </div>
        <ModalFooter>
          <Button variant="outline" size="sm" onClick={() => setSuspendTarget(null)}>Cancel</Button>
          <Button
            variant={suspendTarget?.status === 'suspended' ? 'brand' : 'destructive'}
            size="sm"
            isLoading={suspendMutation.isPending}
            onClick={() =>
              suspendMutation.mutate({
                workspaceId: suspendTarget.id,
                suspend: suspendTarget.status !== 'suspended',
                reason,
              })
            }
          >
            Confirm
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  )
}
