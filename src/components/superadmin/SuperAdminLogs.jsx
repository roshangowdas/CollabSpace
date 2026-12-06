import React, { useState } from 'react'
import { Activity, ShieldAlert } from 'lucide-react'
import { SuperAdminActivity } from './SuperAdminActivity'
import { SuperAdminSecurity } from './SuperAdminSecurity'

export function SuperAdminLogs({ initialSection = 'activity' }) {
  const [section, setSection] = useState(initialSection)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div>
          <h2 className="text-lg font-bold text-foreground">Activity &amp; Security Logs</h2>
          <p className="text-xs text-muted-foreground">
            Track important platform events, user signups/logins, and authentication security telemetry.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-border bg-card p-1 gap-1">
          <button
            type="button"
            onClick={() => setSection('activity')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              section === 'activity'
                ? 'bg-brand text-brand-foreground border border-[#18181B] font-semibold'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            <span>Platform Activity</span>
          </button>
          <button
            type="button"
            onClick={() => setSection('security')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              section === 'security'
                ? 'bg-brand text-brand-foreground border border-[#18181B] font-semibold'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>Security Events</span>
          </button>
        </div>
      </div>

      {section === 'activity' ? <SuperAdminActivity /> : <SuperAdminSecurity />}
    </div>
  )
}
