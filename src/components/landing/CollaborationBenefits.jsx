import React from 'react'
import {
  FileText,
  Kanban,
  MessageSquare,
  PenTool,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react'
import { MagicTransform } from '@/components/ui/magic-transform'

const TRANSFORM_INPUTS = [
  {
    id: 'notes',
    label: 'Sprint_Planning_Notes.md',
    meta: 'Raw meeting notes & action items',
    icon: FileText,
  },
  {
    id: 'threads',
    label: '#product-launch-thread',
    meta: '42 scattered team messages',
    icon: MessageSquare,
  },
  {
    id: 'sketches',
    label: 'Auth_Architecture_Draft.png',
    meta: 'Whiteboard diagram & specs',
    icon: PenTool,
  },
  {
    id: 'access',
    label: 'Team_Access_Requests.csv',
    meta: 'Workspace & role permissions',
    icon: ShieldCheck,
  },
]

const TRANSFORM_OUTPUTS = [
  {
    id: 'kanban-out',
    title: 'Prioritized Sprint Board',
    badge: '4-in-1',
    description: 'Tasks, assignees, and deadlines organized automatically in real time.',
    icon: Kanban,
    accentClass: 'bg-gradient-to-r from-[#E4CBF8] to-[#F1E2FC]',
  },
  {
    id: 'sync-out',
    title: 'Sub-50ms Live Sync',
    badge: '<50ms',
    description: 'Every message, edit, and status change appears instantly across screens.',
    icon: Zap,
    accentClass: 'bg-gradient-to-r from-[#D8F3DC] to-[#ECFDF3]',
  },
  {
    id: 'docs-out',
    title: 'CRDT Co-Authored Specs',
    badge: '0 Conflicts',
    description: 'Zero context switching—docs, chat, and whiteboards stay linked.',
    icon: Sparkles,
    accentClass: 'bg-gradient-to-r from-[#DBEAFE] to-[#EFF6FF]',
  },
  {
    id: 'rls-out',
    title: 'Isolated Private Workspace',
    badge: '100% RLS',
    description: 'Database-enforced PostgreSQL Row-Level Security keeps tenant data private.',
    icon: ShieldCheck,
    accentClass: 'bg-gradient-to-r from-[#FEF3C7] to-[#FFFBEB]',
  },
]

const METRICS = [
  { value: '<50ms', label: 'Real-Time Sync', detail: 'Instant updates across every teammate’s screen' },
  { value: '100%', label: 'Workspace Privacy', detail: 'Strict RLS boundaries keep projects & files isolated' },
  { value: '4-in-1', label: 'Unified Workspace', detail: 'Tasks, chat, docs, and whiteboards in one place' },
  { value: '0', label: 'Context Switching', detail: 'Stay focused without juggling disconnected apps' },
]

export function CollaborationBenefits() {
  return (
    <section id="benefits" className="py-20 md:py-28 bg-background border-t border-border">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <h2 className="font-editorial text-3xl sm:text-4xl md:text-5xl tracking-tight text-foreground">
            Why Teams Choose CollabSpace
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            Watch scattered documents, chats, and sketches transform into structured, real-time
            outcomes—without juggling five different subscriptions.
          </p>
        </div>

        <MagicTransform
          inputs={TRANSFORM_INPUTS}
          outputs={TRANSFORM_OUTPUTS}
          hubLabel="CollabSpace"
          hubSublabel="<50ms Realtime Engine"
        />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {METRICS.map((metric) => (
            <div
              key={metric.label}
              className="rounded-2xl border border-border bg-card p-5 text-center space-y-1.5 shadow-sm"
            >
              <div className="font-editorial text-3xl sm:text-4xl text-foreground">
                {metric.value}
              </div>
              <div className="text-xs sm:text-sm font-bold text-foreground">
                {metric.label}
              </div>
              <p className="text-[11px] sm:text-xs text-muted-foreground leading-snug">
                {metric.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
