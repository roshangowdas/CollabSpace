import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Activity,
  CheckCircle2,
  FileText,
  FolderKanban,
  Kanban,
  Lock,
  MessageSquare,
  PenTool,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react'
import { usePublicLandingStats } from '@/hooks/usePublicLandingStats'

const WORKSPACE_TABS = [
  {
    id: 'kanban',
    label: 'Sprint Kanban',
    icon: Kanban,
    badge: 'Live Drag & Drop',
    headline: 'Tactile sprint boards with zero clutter',
    summary:
      'Organize epics, priorities, and due dates across Todo, In Progress, In Review, and Completed columns with instant optimistic updates.',
    highlights: [
      'Keyboard-accessible drag & drop via dnd-kit',
      'Priority tags, assignees, and activity timelines',
      'Real-time updates across every team member',
    ],
  },
  {
    id: 'docs',
    label: 'CRDT Docs',
    icon: FileText,
    badge: 'Yjs + Hocuspocus',
    headline: 'Conflict-free multiplayer documentation',
    summary:
      'Write specs, meeting notes, and RFCs together in real time with live presence cursors and automatic conflict resolution.',
    highlights: [
      'Rich TipTap editor with slash formatting & links',
      'Live collaborator avatars and cursor indicators',
      'Persistent document versions backed by Supabase',
    ],
  },
  {
    id: 'chat',
    label: 'Team Channels',
    icon: MessageSquare,
    badge: 'Instant Messaging',
    headline: 'Project-scoped channels that stay focused',
    summary:
      'Keep discussions right next to your tasks and files with typing indicators, file attachments, and instant notifications.',
    highlights: [
      'Dedicated channels per project & workspace',
      'Live typing indicators and online presence',
      'Inline file & screenshot previews',
    ],
  },
  {
    id: 'whiteboard',
    label: 'Whiteboards',
    icon: PenTool,
    badge: 'Infinite Canvas',
    headline: 'Sketch architecture and user flows together',
    summary:
      'Brainstorm system diagrams, sprint retrospectives, and wireframes on a shared canvas synced in real time.',
    highlights: [
      'Freehand, shapes, connectors, and sticky notes',
      'Multi-user live canvas synchronization',
      'Export and link directly to project tasks',
    ],
  },
]

const TRUST_PILLARS = [
  {
    icon: ShieldCheck,
    title: 'PostgreSQL Row-Level Security',
    description:
      'Every workspace, project, task, and file is isolated by database-enforced RLS policies—never just frontend checks.',
  },
  {
    icon: Zap,
    title: 'Realtime Sync & Presence',
    description:
      'Powered by Supabase Realtime and Hocuspocus WebSockets for sub-second task updates, chat, and live typing status.',
  },
  {
    icon: Lock,
    title: 'Brute-Force & Auth Protection',
    description:
      'Built-in email verification, password recovery, rate limiting, and Turnstile CAPTCHA protection via Edge Functions.',
  },
]

function StatPill({ label, value, icon: Icon }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-sm">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand/60 text-brand-foreground">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <div className="text-lg font-bold tracking-tight text-foreground leading-none">
          {value}
        </div>
        <div className="mt-1 text-[11px] font-medium text-muted-foreground truncate">
          {label}
        </div>
      </div>
    </div>
  )
}

function TabPreviewCanvas({ activeTab }) {
  if (activeTab === 'kanban') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          {
            col: 'To Do',
            items: [
              { title: 'Design OTP verification flow', tag: 'High', tone: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' },
              { title: 'Audit workspace RLS policies', tag: 'Urgent', tone: 'bg-rose-500/15 text-rose-700 dark:text-rose-300' },
            ],
          },
          {
            col: 'In Progress',
            items: [
              { title: 'CRDT multi-cursor sync', tag: 'Medium', tone: 'bg-sky-500/15 text-sky-700 dark:text-sky-300' },
              { title: 'Realtime presence bar', tag: 'High', tone: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' },
            ],
          },
          {
            col: 'Completed',
            items: [
              { title: 'Supabase auth-guard edge fn', tag: 'Done', tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' },
              { title: 'Role-based workspace invites', tag: 'Done', tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' },
            ],
          },
        ].map((column) => (
          <div
            key={column.col}
            className="rounded-xl border border-border/80 bg-background/80 p-3 space-y-2.5"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
              <span>{column.col}</span>
              <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] text-foreground">
                {column.items.length}
              </span>
            </div>
            {column.items.map((item) => (
              <div
                key={item.title}
                className="rounded-lg border border-border bg-card p-2.5 shadow-sm space-y-2"
              >
                <p className="text-xs font-medium text-foreground leading-snug">{item.title}</p>
                <span className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-semibold ${item.tone}`}>
                  {item.tag}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    )
  }

  if (activeTab === 'docs') {
    return (
      <div className="rounded-xl border border-border/80 bg-background/80 p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <span>Q4 Architecture &amp; Launch Spec.md</span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>3 editors live</span>
          </div>
        </div>
        <div className="space-y-2 text-xs text-muted-foreground leading-relaxed">
          <p className="text-foreground font-semibold text-sm">
            1. Zero-Trust Workspace Isolation
          </p>
          <p>
            Every query passes through PostgreSQL Row-Level Security so workspace members only
            access authorized projects, documents, and attachments.
            <span className="ml-1 inline-flex items-center rounded bg-brand px-1.5 py-0.5 text-[10px] font-semibold text-brand-foreground">
              Sarah editing
            </span>
          </p>
          <p>
            Document state merges automatically via Yjs CRDT updates without overwriting
            teammates&apos; changes.
          </p>
        </div>
      </div>
    )
  }

  if (activeTab === 'chat') {
    return (
      <div className="rounded-xl border border-border/80 bg-background/80 p-4 space-y-3">
        {[
          {
            author: 'Aarav Mehta',
            role: 'Tech Lead',
            time: '10:42 AM',
            msg: 'Just deployed the auth-guard Edge Function—signup verification and rate limits are live.',
          },
          {
            author: 'Maya Lin',
            role: 'Product Designer',
            time: '10:44 AM',
            msg: 'Looks super crisp! Updated the Kanban priority badges in the sprint board too.',
          },
        ].map((chat) => (
          <div key={chat.author} className="flex items-start gap-3 rounded-lg border border-border bg-card p-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-bold text-brand-foreground">
              {chat.author
                .split(' ')
                .map((n) => n[0])
                .join('')}
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-foreground">{chat.author}</span>
                <span className="text-[10px] text-muted-foreground">{chat.role}</span>
                <span className="ml-auto text-[10px] text-muted-foreground">{chat.time}</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{chat.msg}</p>
            </div>
          </div>
        ))}
        <div className="text-[11px] text-muted-foreground italic px-1">
          Rohan is typing in #launch-sprint...
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-border/80 bg-background/80 p-5 flex flex-col sm:flex-row items-center justify-center gap-4 min-h-[210px]">
      <div className="rounded-xl border border-border bg-brand/50 px-4 py-3 text-xs font-semibold text-brand-foreground shadow-sm">
        Client (React + Vite)
      </div>
      <div className="text-xs font-mono text-muted-foreground">── Realtime WS ──▶</div>
      <div className="rounded-xl border border-border bg-card px-4 py-3 text-xs font-semibold text-foreground shadow-sm">
        Supabase + RLS
      </div>
      <div className="text-xs font-mono text-muted-foreground">── CRDT ──▶</div>
      <div className="rounded-xl border border-border bg-secondary px-4 py-3 text-xs font-semibold text-foreground shadow-sm">
        Hocuspocus Docs
      </div>
    </div>
  )
}

export function InteractivePlatformShowcase() {
  const [activeTabId, setActiveTabId] = useState('kanban')
  const { data: stats } = usePublicLandingStats()

  const activeTab = WORKSPACE_TABS.find((t) => t.id === activeTabId) || WORKSPACE_TABS[0]

  const formatStat = (num, fallback) => {
    if (typeof num === 'number' && num > 0) return num.toLocaleString()
    return fallback
  }

  return (
    <section className="py-16 md:py-24 bg-secondary/40 border-b border-border">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 space-y-14">
        {/* 1. Live Platform Telemetry Bar */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Live Platform Telemetry</span>
            </div>
            {stats?.latencyMs != null && (
              <span className="text-xs font-mono text-muted-foreground">
                Supabase Round-Trip: <strong className="text-foreground">{stats.latencyMs}ms</strong>
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <StatPill
              icon={Users}
              label="Active Team Members"
              value={formatStat(stats?.totalUsers, 'Live')}
            />
            <StatPill
              icon={FolderKanban}
              label="Active Projects"
              value={formatStat(stats?.totalProjects, 'Multi-Tenant')}
            />
            <StatPill
              icon={CheckCircle2}
              label="Tasks Completed"
              value={formatStat(stats?.completedTasks, 'Real-Time')}
            />
            <StatPill
              icon={Activity}
              label="Collaborative Docs"
              value={formatStat(stats?.totalDocuments, 'CRDT Synced')}
            />
          </div>
        </div>

        {/* 2. Interactive Workspace Explorer */}
        <div className="space-y-6">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-brand/70 px-3 py-1 text-xs font-semibold text-brand-foreground">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Interactive Workspace Preview</span>
            </div>
            <h2 className="font-editorial text-3xl sm:text-4xl tracking-tight text-foreground">
              One workspace, four real-time engines
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Switch between modules below to see how CollabSpace replaces scattered tools with
              a single cohesive platform.
            </p>
          </div>

          {/* Tab Controls */}
          <div className="flex flex-wrap gap-2">
            {WORKSPACE_TABS.map((tab) => {
              const Icon = tab.icon
              const isActive = tab.id === activeTabId
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTabId(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs sm:text-sm font-medium transition-all ${
                    isActive
                      ? 'border-foreground/20 bg-brand text-brand-foreground shadow-sm'
                      : 'border-border bg-card text-muted-foreground hover:text-foreground hover:bg-card/80'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>

          {/* Tab Detail + Interactive Preview Card */}
          <div className="rounded-2xl border border-border bg-card p-5 sm:p-8 shadow-sm">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center"
              >
                <div className="lg:col-span-5 space-y-4">
                  <span className="inline-block rounded-full bg-secondary px-3 py-1 text-[11px] font-semibold text-foreground border border-border">
                    {activeTab.badge}
                  </span>
                  <h3 className="font-editorial text-2xl sm:text-3xl tracking-tight text-foreground">
                    {activeTab.headline}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {activeTab.summary}
                  </p>
                  <ul className="space-y-2 pt-1">
                    {activeTab.highlights.map((point) => (
                      <li
                        key={point}
                        className="flex items-start gap-2 text-xs sm:text-sm text-foreground"
                      >
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="lg:col-span-7">
                  <TabPreviewCanvas activeTab={activeTab.id} />
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* 3. Architecture & Security Trust Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          {TRUST_PILLARS.map((pillar) => {
            const Icon = pillar.icon
            return (
              <div
                key={pillar.title}
                className="rounded-xl border border-border bg-card p-5 space-y-2.5 shadow-sm"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand/70 text-brand-foreground">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold tracking-tight text-foreground">
                  {pillar.title}
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {pillar.description}
                </p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
