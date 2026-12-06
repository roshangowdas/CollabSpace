import React, { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Search,
  Eye,
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Building2,
  FolderKanban,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  fetchPlatformUsers,
  fetchPlatformUserDetails,
  togglePlatformUserSuspension,
} from '@/services/superAdmin'
import {
  Card,
  Button,
  Badge,
  Avatar,
  Modal,
  ModalFooter,
  Skeleton,
  EmptyState,
  ErrorState,
} from '@/components/ui'

export function SuperAdminUsers() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [verifiedFilter, setVerifiedFilter] = useState('all')
  const [selectedUserId, setSelectedUserId] = useState(null)
  const [suspendTarget, setSuspendTarget] = useState(null)
  const [suspendReason, setSuspendReason] = useState('')

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput)
      setPage(1)
    }, 350)
    return () => clearTimeout(t)
  }, [searchInput])

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['super-admin', 'users', page, debouncedSearch, statusFilter, verifiedFilter],
    queryFn: () =>
      fetchPlatformUsers({
        page,
        pageSize: 15,
        search: debouncedSearch,
        status: statusFilter,
        verified: verifiedFilter,
      }),
    keepPreviousData: true,
  })

  const {
    data: userDetails,
    isLoading: detailsLoading,
    isError: detailsError,
  } = useQuery({
    queryKey: ['super-admin', 'user-details', selectedUserId],
    queryFn: () => fetchPlatformUserDetails(selectedUserId),
    enabled: Boolean(selectedUserId),
  })

  const suspensionMutation = useMutation({
    mutationFn: togglePlatformUserSuspension,
    onSuccess: (_res, vars) => {
      toast.success(vars.suspend ? 'User account suspended' : 'User account reactivated')
      setSuspendTarget(null)
      setSuspendReason('')
      queryClient.invalidateQueries({ queryKey: ['super-admin', 'users'] })
      queryClient.invalidateQueries({ queryKey: ['super-admin', 'overview'] })
      if (selectedUserId) {
        queryClient.invalidateQueries({ queryKey: ['super-admin', 'user-details', selectedUserId] })
      }
    },
    onError: (err) => {
      toast.error(err?.message || 'Failed to update account status')
    },
  })

  const users = data?.users || []
  const pagination = data?.pagination || { page: 1, pageSize: 15, total: 0 }
  const totalPages = Math.max(1, Math.ceil(pagination.total / pagination.pageSize))

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-foreground">Platform Users</h2>
        <p className="text-xs text-muted-foreground">
          Manage all registered accounts across CollabSpace. Passwords and auth secrets are never exposed.
        </p>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name or username..."
            className="w-full text-xs bg-card border border-border rounded-lg pl-8 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-ring"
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

        <select
          value={verifiedFilter}
          onChange={(e) => {
            setVerifiedFilter(e.target.value)
            setPage(1)
          }}
          className="text-xs bg-card border border-border rounded-lg px-2.5 py-2"
        >
          <option value="all">All Verification</option>
          <option value="verified">Email Verified</option>
          <option value="unverified">Unverified</option>
        </select>
      </div>

      {isLoading ? (
        <Card className="p-4 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </Card>
      ) : isError ? (
        <ErrorState
          title="Unable to load users"
          message={error?.message || 'Database query failed.'}
          onRetry={() => refetch()}
        />
      ) : users.length === 0 ? (
        <EmptyState
          title="No users found"
          description="No registered users match your current search or filter criteria."
        />
      ) : (
        <Card className="border-border/80 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-muted-foreground font-semibold">
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Verification</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Workspaces</th>
                  <th className="py-3 px-4">Projects</th>
                  <th className="py-3 px-4">Joined</th>
                  <th className="py-3 px-4">Last Login</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {users.map((u) => {
                  const isSuspended = u.account_status === 'suspended'
                  return (
                    <tr key={u.id} className="hover:bg-muted/20">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <Avatar src={u.avatar_url} name={u.full_name} size="xs" />
                          <div className="min-w-0">
                            <p className="font-semibold text-foreground truncate">{u.full_name}</p>
                            <p className="text-[11px] text-muted-foreground truncate">
                              {u.email || `@${u.username}`}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant={u.email_verified ? 'secondary' : 'outline'}>
                          {u.email_verified ? 'Verified' : 'Pending'}
                        </Badge>
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant={isSuspended ? 'destructive' : 'secondary'}>
                          {isSuspended ? 'Suspended' : 'Active'}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 tabular-nums">{u.workspaces_count}</td>
                      <td className="py-3 px-4 tabular-nums">{u.projects_count}</td>
                      <td className="py-3 px-4 text-muted-foreground">
                        {new Date(u.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 text-muted-foreground">
                        {u.last_sign_in_at ? new Date(u.last_sign_in_at).toLocaleString() : 'Never'}
                      </td>
                      <td className="py-3 px-4 text-right space-x-1.5">
                        <Button
                          size="xs"
                          variant="outline"
                          leftIcon={Eye}
                          onClick={() => setSelectedUserId(u.id)}
                        >
                          Inspect
                        </Button>
                        <Button
                          size="xs"
                          variant={isSuspended ? 'secondary' : 'destructive'}
                          leftIcon={isSuspended ? CheckCircle2 : Ban}
                          onClick={() => setSuspendTarget(u)}
                        >
                          {isSuspended ? 'Reactivate' : 'Suspend'}
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-muted/20 text-xs">
            <span className="text-muted-foreground">
              Page {pagination.page} of {totalPages} ({pagination.total} users)
            </span>
            <div className="flex items-center gap-2">
              <Button
                size="xs"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                leftIcon={ChevronLeft}
              >
                Prev
              </Button>
              <Button
                size="xs"
                variant="outline"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                rightIcon={ChevronRight}
              >
                Next
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* User Details Modal */}
      <Modal
        isOpen={Boolean(selectedUserId)}
        onClose={() => setSelectedUserId(null)}
        title="Platform User Details"
        size="lg"
      >
        {detailsLoading ? (
          <div className="space-y-3 py-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : detailsError || !userDetails?.user ? (
          <ErrorState title="Failed to load user details" message="Could not retrieve user record." />
        ) : (
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/20">
              <Avatar src={userDetails.user.avatar_url} name={userDetails.user.full_name} size="md" />
              <div className="min-w-0 flex-1">
                <p className="font-bold text-sm text-foreground">{userDetails.user.full_name}</p>
                <p className="text-muted-foreground">{userDetails.user.email}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Last sign in:{' '}
                  {userDetails.user.last_sign_in_at
                    ? new Date(userDetails.user.last_sign_in_at).toLocaleString()
                    : 'Never'}
                </p>
              </div>
              <Badge variant={userDetails.user.account_status === 'suspended' ? 'destructive' : 'secondary'}>
                {userDetails.user.account_status}
              </Badge>
            </div>

            <div className="space-y-1.5">
              <h4 className="font-semibold flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5" /> Workspaces ({userDetails.workspaces?.length || 0})
              </h4>
              {(userDetails.workspaces || []).length === 0 ? (
                <p className="text-muted-foreground">No workspace memberships.</p>
              ) : (
                <div className="space-y-1">
                  {userDetails.workspaces.map((w, idx) => (
                    <div key={idx} className="flex justify-between p-2 rounded border border-border/60">
                      <span>{w.workspace?.name || 'Workspace'}</span>
                      <Badge variant="outline">{w.role}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <h4 className="font-semibold flex items-center gap-1.5">
                <FolderKanban className="h-3.5 w-3.5" /> Projects ({userDetails.projects?.length || 0})
              </h4>
              {(userDetails.projects || []).length === 0 ? (
                <p className="text-muted-foreground">No project memberships.</p>
              ) : (
                <div className="space-y-1">
                  {userDetails.projects.map((p, idx) => (
                    <div key={idx} className="flex justify-between p-2 rounded border border-border/60">
                      <span>{p.project?.name || 'Project'}</span>
                      <Badge variant="outline">{p.role}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <h4 className="font-semibold flex items-center gap-1.5">
                <ShieldAlert className="h-3.5 w-3.5" /> Account Security Events ({userDetails.securityEvents?.length || 0})
              </h4>
              {(userDetails.securityEvents || []).length === 0 ? (
                <p className="text-muted-foreground">No security events recorded for this account.</p>
              ) : (
                <div className="space-y-1 max-h-36 overflow-y-auto">
                  {userDetails.securityEvents.map((ev) => (
                    <div key={ev.id} className="flex justify-between p-2 rounded border border-border/60">
                      <span className="font-mono">{ev.event_type} ({ev.endpoint})</span>
                      <span className="text-muted-foreground">{new Date(ev.created_at).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Suspend / Reactivate Confirmation Modal */}
      <Modal
        isOpen={Boolean(suspendTarget)}
        onClose={() => {
          setSuspendTarget(null)
          setSuspendReason('')
        }}
        title={suspendTarget?.account_status === 'suspended' ? 'Reactivate User Account' : 'Suspend User Account'}
        size="sm"
      >
        <div className="space-y-3 text-xs">
          <p className="text-muted-foreground">
            {suspendTarget?.account_status === 'suspended'
              ? `Restore login access for ${suspendTarget?.full_name}?`
              : `Temporarily suspend ${suspendTarget?.full_name}? They will be blocked from signing in until reactivated.`}
          </p>
          {suspendTarget?.account_status !== 'suspended' && (
            <input
              type="text"
              value={suspendReason}
              onChange={(e) => setSuspendReason(e.target.value)}
              placeholder="Reason for suspension (audit log)"
              className="w-full text-xs bg-background border border-border rounded-lg px-3 py-2"
            />
          )}
        </div>
        <ModalFooter>
          <Button variant="outline" size="sm" onClick={() => setSuspendTarget(null)}>
            Cancel
          </Button>
          <Button
            variant={suspendTarget?.account_status === 'suspended' ? 'brand' : 'destructive'}
            size="sm"
            isLoading={suspensionMutation.isPending}
            onClick={() =>
              suspensionMutation.mutate({
                userId: suspendTarget.id,
                suspend: suspendTarget.account_status !== 'suspended',
                reason: suspendReason,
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
