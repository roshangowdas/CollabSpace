import React from 'react'
import { motion } from 'framer-motion'
import {
  TrendingUp,
  Cpu,
  ShieldCheck,
  Sparkles,
  Zap,
  Clock,
  Layers,
  Database
} from 'lucide-react'
import { Card, CardContent, Badge } from '@/components/ui'

const METRICS = [
  {
    value: '<50ms',
    label: 'Real-Time Sync',
    desc: 'Updates appear instantly across every teammate’s screen',
  },
  {
    value: '100%',
    label: 'Workspace Privacy',
    desc: 'Strict boundaries keep team projects and files isolated',
  },
  {
    value: '4-in-1',
    label: 'Unified Workspace',
    desc: 'Tasks, chat, docs, and files in one connected place',
  },
  {
    value: '0',
    label: 'Context Switching',
    desc: 'Stay focused without juggling multiple disconnected apps',
  },
]

export function CollaborationBenefits() {
  return (
    <section id="benefits" className="py-20 md:py-28 border-t border-[#D8D4C5] bg-[#EFECE0]/55 scroll-mt-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 space-y-14">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D8D4C5] bg-[#FAF9EE] px-3 py-1 text-xs font-semibold text-[#18181B]">
            <TrendingUp className="h-3.5 w-3.5 text-[#18181B]" />
            Productivity Advantages
          </div>

          <h2 className="font-editorial text-3xl sm:text-4xl md:text-5xl tracking-tight text-[#18181B]">
            Why Teams Choose CollabSpace
          </h2>

          <p className="text-sm sm:text-base text-[#585855] leading-relaxed">
            Built for fast-moving teams that want clarity, speed, and security without juggling five different subscriptions.
          </p>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {METRICS.map((m, index) => (
            <motion.div
              key={m.label}
              initial={{ opacity: 0, scale: 0.96 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              className="p-6 rounded-2xl border border-[#D8D4C5] bg-[#FAF9EE] text-center space-y-2"
            >
              <div className="font-editorial text-3xl sm:text-4xl font-bold tracking-tight text-[#18181B]">
                {m.value}
              </div>
              <div className="text-xs sm:text-sm font-semibold text-[#18181B]">
                {m.label}
              </div>
              <p className="text-[11px] text-[#585855] leading-relaxed">
                {m.desc}
              </p>
            </motion.div>
          ))}
        </div>

        {/* Value Highlights */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <Card className="p-6 space-y-4 rounded-2xl border border-[#D8D4C5] bg-[#FAF9EE]">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[#E4CBF8] border border-[#18181B] text-[#18181B]">
                <Database className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-foreground">
                  Private &amp; Reliable by Design
                </h3>
                <span className="text-xs text-muted-foreground">Your team&apos;s data stays strictly yours</span>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Every workspace is isolated from the ground up so your private tasks, discussions, files, and documents never cross organization boundaries. Collaborate confidently with teammates and external guests.
            </p>
          </Card>

          <Card className="p-6 space-y-4 rounded-2xl border border-[#D8D4C5] bg-[#FAF9EE]">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[#E4CBF8] border border-[#18181B] text-[#18181B]">
                <Cpu className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-foreground">
                  Fast on Every Device
                </h3>
                <span className="text-xs text-muted-foreground">Instant navigation from desktop to mobile</span>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Filter sprint boards, reply in project channels, and co-edit notes without waiting on page reloads—whether you are at your desk, on a tablet, or checking in from your phone.
            </p>
          </Card>
        </div>
      </div>
    </section>
  )
}

