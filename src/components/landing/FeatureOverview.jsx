import React from 'react'
import { motion } from 'framer-motion'
import {
  MessageSquare,
  Kanban,
  FileText,
  ShieldCheck,
  Zap,
  Users,
  Bell,
  Lock,
  ArrowRight
} from 'lucide-react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Badge } from '@/components/ui'

const FEATURES = [
  {
    icon: Kanban,
    title: 'Kanban Sprint Boards',
    description:
      'Organize backlogs, set priorities, and track deadlines with drag-and-drop boards that update live for your entire team.',
    badge: 'Task Tracking',
  },
  {
    icon: MessageSquare,
    title: 'Real-Time Team Chat',
    description:
      'Keep conversations organized by project and topic with instant messages, threads, reactions, and live teammate presence.',
    badge: 'Instant Sync',
  },
  {
    icon: FileText,
    title: 'Live Co-Authored Docs',
    description:
      'Write meeting notes, project specs, and team playbooks together in real time—linked directly to your active tasks.',
    badge: 'Unified Docs',
  },
  {
    icon: ShieldCheck,
    title: 'Workspace Data Isolation',
    description:
      'Keep every organization’s projects, files, and conversations strictly private with verified server-side access controls.',
    badge: 'Privacy First',
  },
  {
    icon: Users,
    title: 'Role-Based Permissions',
    description:
      'Assign Owner, Admin, Member, or Guest roles in seconds so every collaborator has the exact access they need.',
    badge: 'Access Control',
  },
  {
    icon: Bell,
    title: 'Unified Activity & Alerts',
    description:
      'Stay on top of task assignments, mentions, and project milestones without digging through noisy email threads.',
    badge: 'Smart Inbox',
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
            Replace scattered chats, spreadsheets, and docs. CollabSpace brings your team&apos;s daily work into one focused workspace.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((feat, index) => {
            const Icon = feat.icon
            return (
              <motion.div
                key={feat.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: index * 0.05 }}
              >
                <Card className="h-full rounded-2xl border border-[#D8D4C5] bg-[#FAF9EE] hover:border-[#18181B] hover:-translate-y-0.5 transition-all duration-200 shadow-sm">
                  <CardHeader className="p-6 pb-3 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E4CBF8] border border-[#18181B] text-[#18181B]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <Badge variant="outline" size="sm" className="font-mono text-[10px] border-[#D8D4C5] bg-[#EFECE0] text-[#585855]">
                        {feat.badge}
                      </Badge>
                    </div>

                    <CardTitle className="text-base font-bold tracking-tight text-[#18181B] pt-1">
                      {feat.title}
                    </CardTitle>
                  </CardHeader>

                  <CardContent className="p-6 pt-0 text-xs sm:text-sm text-[#585855] leading-relaxed">
                    {feat.description}
                  </CardContent>
                </Card>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

