import React, { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, ChevronLeft, ChevronRight } from 'lucide-react'
import { fetchPlatformProjects } from '@/services/superAdmin'
import { Card, Button, Badge, Skeleton, EmptyState, ErrorState } from '@/components/ui'

export function SuperAdminProjects() {
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput)
      setPage(1)
    }, 350)
    return () => clearTimeout(t)
  }, [searchInput])

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['super-admin', 'projects', page, debouncedSearch, statusFilter],
    queryFn: () =>
      fetchPlatformProjects({ page, pageSize: 15, search: debouncedSearch, status: statusFilter }),
    keepPreviousData: true,
  })

  const projects = data?.projects || []
  const pagination = data?.pagination || { page: 1, pageSize: 15, total: 0 }
  const totalPages = Math.max(1, Math.ceil(pagination.total / pagination.pageSize))

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-foreground">Platform Projects</h2>
        <p className="text-xs text-muted-foreground">
          Platform-wide project oversight across all workspaces without exposing private task comments or files.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search projects by name or key..."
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
          <option value="completed">Completed</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {isLoading ? (
        <Card className="p-4 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </Card>
      ) : isError ? (
        <ErrorState title="Failed to load projects" message={error?.message} onRetry={() => refetch()} />
      ) : projects.length === 0 ? (
        <EmptyState title="No projects found" description="No platform projects match your filters." />
      ) : (
        <Card className="border-border/80 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-muted-foreground font-semibold">
                  <th className="py-3 px-4">Project</th>
                  <th className="py-3 px-4">Workspace</th>
                  <th className="py-3 px-4">Creator</th>
                  <th className="py-3 px-4">Members</th>
                  <th className="py-3 px-4">Tasks</th>
                  <th className="py-3 px-4">Progress</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {projects.map((p) => (
                  <tr key={p.id} className="hover:bg-muted/20">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-foreground">{p.name}</p>
                      <p className="text-[11px] font-mono text-muted-foreground">{p.key}</p>
                    </td>
                    <td className="py-3 px-4">{p.workspace?.name || 'Workspace'}</td>
                    <td className="py-3 px-4">{p.creator?.full_name || 'User'}</td>
                    <td className="py-3 px-4 tabular-nums">{p.members_count}</td>
                    <td className="py-3 px-4 tabular-nums">{p.tasks_count}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2 min-w-[90px]">
                        <div className="h-1.5 flex-1 rounded-full bg-muted overflow-hidden">
                          <div className="h-full bg-foreground" style={{ width: `${p.completion_rate}%` }} />
                        </div>
                        <span className="text-[11px] font-mono">{p.completion_rate}%</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant="outline">{p.status}</Badge>
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      {new Date(p.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-muted/20 text-xs">
            <span className="text-muted-foreground">
              Page {pagination.page} of {totalPages} ({pagination.total} projects)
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
