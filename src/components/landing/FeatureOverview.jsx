import React from 'react'
import {
  MessageSquare,
  Kanban,
  FileText,
  ShieldCheck,
  Zap,
  Users,
  Bell,
  Lock,
  PenTool,
} from 'lucide-react'
import { FanHover } from '@/components/ui/fan-hover'

const FEATURE_STACKS = [
  {
    id: 'execution',
    label: 'Execution & Planning',
    subtitle: 'Hover to fan out',
    cards: [
      {
        id: 'kanban',
        icon: Kanban,
        title: 'Kanban Sprint Boards',
        description:
          'Organize backlogs, set priorities, and track deadlines with drag-and-drop boards that update live for your entire team.',
        badge: 'Task Tracking',
      },
      {
        id: 'alerts',
        icon: Bell,
        title: 'Unified Activity & Alerts',
        description:
          'Stay on top of task assignments, mentions, and project milestones without digging through noisy email threads.',
        badge: 'Smart Inbox',
      },
      {
        id: 'whiteboards',
        icon: PenTool,
        title: 'Infinite Whiteboards',
        description:
          'Sketch system architecture, wireframes, and sprint retrospectives together on a real-time collaborative canvas.',
        badge: 'Visual Canvas',
      },
    ],
  },
  {
    id: 'collaboration',
    label: 'Real-Time Collaboration',
    subtitle: 'Hover to fan out',
    cards: [
      {
        id: 'chat',
        icon: MessageSquare,
        title: 'Real-Time Team Chat',
        description:
          'Keep conversations organized by project and topic with instant messages, threads, reactions, and live teammate presence.',
        badge: 'Instant Sync',
      },
      {
        id: 'docs',
        icon: FileText,
        title: 'Live Co-Authored Docs',
        description:
          'Write meeting notes, project specs, and team playbooks together in real time—linked directly to your active tasks.',
        badge: 'Unified Docs',
      },
      {
        id: 'presence',
        icon: Zap,
        title: 'Live Presence & Cursors',
        description:
          'See who is online, viewing a project, or actively editing a document with sub-second WebSocket presence updates.',
        badge: 'Realtime WS',
      },
    ],
  },
  {
    id: 'security',
    label: 'Security & Governance',
    subtitle: 'Hover to fan out',
    cards: [
      {
        id: 'isolation',
        icon: ShieldCheck,
        title: 'Workspace Data Isolation',
        description:
          'Keep every organization’s projects, files, and conversations strictly private with verified server-side access controls.',
        badge: 'Privacy First',
      },
      {
        id: 'rbac',
        icon: Users,
        title: 'Role-Based Permissions',
        description:
          'Assign Owner, Admin, Developer, Designer, or Member roles in seconds so every collaborator has exact access.',
        badge: 'Access Control',
      },
      {
        id: 'auth-guard',
        icon: Lock,
        title: 'Auth Guard & Verification',
        description:
          'Protect every workspace with email verification, password recovery, rate limiting, and Edge Function security.',
        badge: 'Zero Trust',
      },
    ],
  },
]

export function FeatureOverview() {
  return (
    <section id="features" className="py-20 md:py-28 border-t border-[#D8D4C5] bg-[#EFECE0]/55 scroll-mt-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 space-y-14">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D8D4C5] bg-[#FAF9EE] px-3 py-1 text-xs font-semibold text-[#18181B]">
            <Zap className="h-3.5 w-3.5 text-[#18181B]" />
            Core Capabilities
          </div>

          <h2 className="font-editorial text-3xl sm:text-4xl md:text-5xl tracking-tight text-[#18181B]">
            Everything Your Team Needs in One Place
          </h2>

          <p className="text-sm sm:text-base text-[#585855] leading-relaxed">
            Replace scattered chats, spreadsheets, and docs. Hover any stack below to fan open CollabSpace&apos;s core capabilities.
          </p>
        </div>

        <FanHover stacks={FEATURE_STACKS} />
      </div>
    </section>
  )
}

