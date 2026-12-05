import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ShieldAlert, Lock, ChevronLeft, ChevronRight } from 'lucide-react'
import { fetchPlatformSecurityEvents } from '@/services/superAdmin'
import { Card, CardHeader, CardTitle, CardContent, Button, Badge, Skeleton, EmptyState, ErrorState } from '@/components/ui'

export function SuperAdminSecurity() {
  const [page, setPage] = useState(1)
  const [eventType, setEventType] = useState('all')
  const [severity, setSeverity] = useState('all')

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['super-admin', 'security', page, eventType, severity],
    queryFn: () => fetchPlatformSecurityEvents({ page, pageSize: 20, eventType, severity }),
    keepPreviousData: true,
  })

  const events = data?.events || []
  const activeBlocks = data?.activeBlocks || []
  const adminAuditLogs = data?.adminAuditLogs || []
  const pagination = data?.pagination || { page: 1, pageSize: 20, total: 0 }
  const totalPages = Math.max(1, Math.ceil(pagination.total / pagination.pageSize))

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-foreground">Security Monitoring</h2>
          <p className="text-xs text-muted-foreground">
            Real authentication security logs, active brute-force blocks, and immutable Platform Owner audit trail.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={eventType}
            onChange={(e) => {
              setEventType(e.target.value)
              setPage(1)
            }}
            className="text-xs bg-card border border-border rounded-lg px-2.5 py-2"
          >
            <option value="all">All Event Types</option>
            <option value="failed_login">Failed Login</option>
            <option value="rate_limit_triggered">Rate Limit Triggered</option>
            <option value="temporary_block">Temporary Block</option>
            <option value="password_reset_request">Password Reset Request</option>
            <option value="captcha_failed">CAPTCHA Failed</option>
            <option value="otp_abuse">OTP Abuse</option>
            <option value="signup_abuse">Signup Abuse</option>
          </select>

          <select
            value={severity}
            onChange={(e) => {
              setSeverity(e.target.value)
              setPage(1)
            }}
            className="text-xs bg-card border border-border rounded-lg px-2.5 py-2"
          >
            <option value="all">All Severities</option>
            <option value="info">Info</option>
            <option value="warning">Warning</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>
      </div>

      {/* Active Rate Limit Blocks & Admin Audit */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="border-border/80">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Lock className="h-4 w-4" />
              Active Temporary Blocks ({activeBlocks.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs">
            {activeBlocks.length === 0 ? (
              <p className="text-muted-foreground py-3">No active temporary rate-limit blocks.</p>
            ) : (
              <div className="space-y-2">
                {activeBlocks.map((b) => (
                  <div key={b.id} className="flex justify-between p-2 rounded border border-border/60">
                    <span className="font-mono">{b.scope_type} • {b.endpoint} ({b.failed_count} fails)</span>
                    <span className="text-muted-foreground">Until {new Date(b.blocked_until).toLocaleTimeString()}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/80">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <ShieldAlert className="h-4 w-4" />
              Platform Owner Audit Trail ({adminAuditLogs.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs">
            {adminAuditLogs.length === 0 ? (
              <p className="text-muted-foreground py-3">No administrative actions recorded yet.</p>
            ) : (
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {adminAuditLogs.map((log) => (
                  <div key={log.id} className="flex justify-between p-2 rounded border border-border/60">
                    <span>
                      <strong className="font-mono">{log.action}</strong> • {log.target_label || log.target_type}
                    </span>
                    <span className="text-muted-foreground">{new Date(log.created_at).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {isLoading ? (
        <Card className="p-4 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </Card>
      ) : isError ? (
        <ErrorState title="Failed to load security logs" message={error?.message} onRetry={() => refetch()} />
      ) : events.length === 0 ? (
        <EmptyState title="No security events" description="No authentication security events match your filters." />
      ) : (
        <Card className="border-border/80 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-muted-foreground font-semibold">
                  <th className="py-3 px-4">Event Type</th>
                  <th className="py-3 px-4">Endpoint</th>
                  <th className="py-3 px-4">Account Hash</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-muted/20">
                    <td className="py-3 px-4 font-mono font-semibold">{ev.event_type}</td>
                    <td className="py-3 px-4 font-mono">{ev.endpoint}</td>
                    <td className="py-3 px-4 font-mono text-muted-foreground">{ev.account_hash_prefix || '—'}</td>
                    <td className="py-3 px-4">
                      <Badge variant={ev.severity === 'high' || ev.severity === 'critical' ? 'destructive' : 'secondary'}>
                        {ev.severity}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      {new Date(ev.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
