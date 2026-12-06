import React from 'react'
import { motion } from 'framer-motion'
import {
  Layers,
  UserPlus,
  Rocket,
  CheckCircle2,
  ArrowRight
} from 'lucide-react'
import { Card, CardContent, Badge } from '@/components/ui'

const STEPS = [
  {
    step: '01',
    icon: Layers,
    title: 'Create Your Workspace',
    description:
      'Set up a dedicated home for your team in seconds—complete with private file storage, sprint boards, and project channels.',
    highlight: 'Ready in Seconds',
  },
  {
    step: '02',
    icon: UserPlus,
    title: 'Invite Teammates & Set Roles',
    description:
      'Invite collaborators or external clients via email or link, and assign Owner, Admin, Member, or Guest permissions.',
    highlight: 'Clear Permissions',
  },
  {
    step: '03',
    icon: Rocket,
    title: 'Plan, Collaborate & Ship',
    description:
      'Move tasks across boards, discuss updates in live channels, co-edit docs, and track team progress from one place.',
    highlight: 'Zero Context Switching',
  },
]

export function HowItWorks() {
  return (
    <section id="how-it-works" className="py-20 md:py-28 border-t border-[#D8D4C5] bg-[#FAF9EE] scroll-mt-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 space-y-14">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D8D4C5] bg-[#EFECE0] px-3 py-1 text-xs font-semibold text-[#18181B]">
            Simple 3-Step Setup
          </div>

          <h2 className="font-editorial text-3xl sm:text-4xl md:text-5xl tracking-tight text-[#18181B]">
            How CollabSpace Works
          </h2>

          <p className="text-sm sm:text-base text-[#585855] leading-relaxed">
            Go from fragmented tools to a calm, connected team workspace in minutes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
          {STEPS.map((s, index) => {
            const Icon = s.icon
            return (
              <motion.div
                key={s.step}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: index * 0.1 }}
                className="relative"
              >
                <Card className="h-full rounded-2xl border border-[#D8D4C5] bg-[#EFECE0]/50 p-6 flex flex-col justify-between space-y-6 hover:border-[#18181B] hover:-translate-y-0.5 transition-all duration-200">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-2xl font-extrabold text-[#18181B]/40">
                        {s.step}
                      </span>
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E4CBF8] border border-[#18181B] text-[#18181B]">
                        <Icon className="h-5 w-5" />
                      </div>
                    </div>

                    <h3 className="text-base font-bold tracking-tight text-[#18181B]">
                      {s.title}
                    </h3>

                    <p className="text-xs sm:text-sm text-[#585855] leading-relaxed">
                      {s.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#D8D4C5] flex items-center justify-between text-xs">
                    <span className="text-[#6B6B68] font-medium">Outcome:</span>
                    <Badge variant="outline" size="sm" className="border-[#D8D4C5] bg-[#FAF9EE] text-[#18181B]">
                      {s.highlight}
                    </Badge>
                  </div>
                </Card>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

