'use client'

import React, { useState } from 'react'
import { motion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import { ArrowRight, Layers, Sparkles } from 'lucide-react'
import { cn } from '@/utils/cn'

export interface MagicTransformInput {
  id: string
  label: string
  meta: string
  icon: LucideIcon
}

export interface MagicTransformOutput {
  id: string
  title: string
  badge: string
  description: string
  icon: LucideIcon
  accentClass: string
}

export interface MagicTransformProps {
  inputs: MagicTransformInput[]
  outputs: MagicTransformOutput[]
  hubLabel?: string
  hubSublabel?: string
  className?: string
}

export function MagicTransform({
  inputs,
  outputs,
  hubLabel = 'CollabSpace',
  hubSublabel = '<50ms Realtime Engine',
  className,
}: MagicTransformProps) {
  const [activeIndex, setActiveIndex] = useState<number>(0)

  return (
    <div
      className={cn(
        'relative rounded-3xl border border-[#D8D4C5] bg-[#FAF9EE] p-5 sm:p-8 lg:p-10 shadow-sm overflow-hidden dark:border-border dark:bg-card',
        className
      )}
    >
      {/* Subtle radial lavender glow behind center hub */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_60%_at_50%_50%,rgba(228,203,248,0.35),transparent_70%)]"
      />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-11 gap-6 lg:gap-4 items-center">
        {/* Left Column: Raw Documents Flying In */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between px-1 pb-1">
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#6B6B68] dark:text-muted-foreground">
              Scattered Inputs
            </span>
            <span className="text-[10px] font-mono text-[#6B6B68] dark:text-muted-foreground">
              Flying in →
            </span>
          </div>

          {inputs.map((item, idx) => {
            const Icon = item.icon
            const isSelected = activeIndex === idx
            return (
              <motion.button
                key={item.id}
                type="button"
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => setActiveIndex(idx)}
                initial={{ opacity: 0, x: -24 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                animate={{
                  x: isSelected ? 10 : [0, 6, 0],
                }}
                transition={{
                  x: isSelected
                    ? { type: 'spring', stiffness: 260, damping: 20 }
                    : {
                        duration: 3.2,
                        repeat: Infinity,
                        ease: 'easeInOut',
                        delay: idx * 0.45,
                      },
                }}
                className={cn(
                  'w-full text-left flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 transition-colors',
                  isSelected
                    ? 'border-[#18181B] bg-[#EFECE0] shadow-sm dark:border-foreground/60 dark:bg-secondary'
                    : 'border-[#D8D4C5] bg-white/80 hover:border-[#18181B]/50 dark:border-border dark:bg-background/70'
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#D8D4C5] bg-[#EFECE0] text-[#18181B] dark:border-border dark:bg-secondary dark:text-foreground">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#18181B] dark:text-foreground truncate">
                      {item.label}
                    </p>
                    <p className="text-[11px] text-[#6B6B68] dark:text-muted-foreground truncate">
                      {item.meta}
                    </p>
                  </div>
                </div>
                <ArrowRight
                  className={cn(
                    'h-3.5 w-3.5 shrink-0 transition-transform',
                    isSelected
                      ? 'translate-x-0.5 text-[#18181B] dark:text-foreground'
                      : 'text-[#6B6B68]/60'
                  )}
                />
              </motion.button>
            )
          })}
        </div>

        {/* Center Column: CollabSpace Transform Hub */}
        <div className="lg:col-span-3 flex flex-col items-center justify-center py-4 lg:py-0">
          <div className="relative flex items-center justify-center">
            {/* Pulsing outer ring */}
            <motion.div
              animate={{ scale: [1, 1.14, 1], opacity: [0.45, 0.15, 0.45] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute h-28 w-28 rounded-3xl bg-[#E4CBF8] border border-[#18181B]/20"
            />
            <div className="relative flex flex-col items-center justify-center h-24 w-24 rounded-2xl border-2 border-[#18181B] bg-[#E4CBF8] text-[#18181B] shadow-md">
              <Layers className="h-7 w-7 mb-1" />
              <span className="text-[10px] font-bold tracking-tight uppercase">
                Transform
              </span>
            </div>
          </div>

          <div className="mt-4 text-center space-y-0.5">
            <div className="inline-flex items-center gap-1 text-xs font-bold text-[#18181B] dark:text-foreground">
              <Sparkles className="h-3.5 w-3.5 text-[#18181B] dark:text-foreground" />
              <span>{hubLabel}</span>
            </div>
            <p className="text-[11px] font-mono text-[#6B6B68] dark:text-muted-foreground">
              {hubSublabel}
            </p>
          </div>
        </div>

        {/* Right Column: Colorful Structured Results */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between px-1 pb-1">
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#6B6B68] dark:text-muted-foreground">
              Structured Outcomes
            </span>
            <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 font-semibold">
              ● Live Results
            </span>
          </div>

          {outputs.map((out, idx) => {
            const Icon = out.icon
            const isHighlighted = activeIndex === idx
            return (
              <motion.div
                key={out.id}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => setActiveIndex(idx)}
                initial={{ opacity: 0, x: 24 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                animate={{
                  scale: isHighlighted ? 1.02 : 1,
                  x: isHighlighted ? 0 : [0, -4, 0],
                }}
                transition={{
                  scale: { type: 'spring', stiffness: 260, damping: 20 },
                  x: isHighlighted
                    ? { type: 'spring', stiffness: 260, damping: 20 }
                    : {
                        duration: 3.4,
                        repeat: Infinity,
                        ease: 'easeInOut',
                        delay: idx * 0.45,
                      },
                }}
                className={cn(
                  'cursor-pointer rounded-xl border p-3.5 transition-all',
                  isHighlighted
                    ? 'border-[#18181B] shadow-md dark:border-foreground/60'
                    : 'border-[#D8D4C5] opacity-90 hover:opacity-100 dark:border-border',
                  out.accentClass
                )}
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/85 text-[#18181B] border border-black/10 shadow-sm">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#18181B] truncate">
                        {out.title}
                      </p>
                      <span className="shrink-0 rounded-full bg-white/85 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#18181B] border border-black/10">
                        {out.badge}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#3F3F3C] leading-snug">
                      {out.description}
                    </p>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default MagicTransform
