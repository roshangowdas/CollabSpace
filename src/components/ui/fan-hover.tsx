'use client'

import React, { useState } from 'react'
import { motion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/utils/cn'

export interface FanHoverCardItem {
  id: string
  icon: LucideIcon
  badge: string
  title: string
  description: string
}

export interface FanHoverStackItem {
  id: string
  label: string
  subtitle: string
  cards: FanHoverCardItem[]
}

export interface FanHoverProps {
  stacks: FanHoverStackItem[]
  className?: string
}

const REST_TRANSFORMS = [
  { x: 0, y: 0, rotate: 0, scale: 1, zIndex: 30 },
  { x: 8, y: -10, rotate: 3.5, scale: 0.97, zIndex: 20 },
  { x: -8, y: -18, rotate: -3.5, scale: 0.94, zIndex: 10 },
]

const FAN_TRANSFORMS = [
  { x: -24, y: -8, rotate: -7, scale: 1.02, zIndex: 30 },
  { x: 0, y: -42, rotate: 0, scale: 1.03, zIndex: 40 },
  { x: 24, y: -12, rotate: 7, scale: 1.02, zIndex: 20 },
]

export function FanHover({ stacks, className }: FanHoverProps) {
  const [hoveredStackId, setHoveredStackId] = useState<string | null>(null)

  return (
    <div
      className={cn(
        'grid grid-cols-1 lg:grid-cols-3 gap-10 lg:gap-8 items-stretch pt-8 pb-4',
        className
      )}
    >
      {stacks.map((stack) => {
        const isHovered = hoveredStackId === stack.id
        const isDimmed = hoveredStackId !== null && !isHovered

        return (
          <div
            key={stack.id}
            onMouseEnter={() => setHoveredStackId(stack.id)}
            onMouseLeave={() => setHoveredStackId(null)}
            onFocus={() => setHoveredStackId(stack.id)}
            onBlur={() => setHoveredStackId(null)}
            onClick={() =>
              setHoveredStackId((prev) => (prev === stack.id ? null : stack.id))
            }
            tabIndex={0}
            role="group"
            aria-label={stack.label}
            className={cn(
              'relative flex flex-col justify-between rounded-3xl p-4 sm:p-5 transition-all duration-300 outline-none cursor-pointer',
              'focus-visible:ring-2 focus-visible:ring-foreground/40',
              isDimmed ? 'opacity-35 scale-[0.97]' : 'opacity-100 scale-100'
            )}
          >
            {/* Stack Header */}
            <div className="mb-8 flex items-center justify-between px-1">
              <div>
                <h3 className="text-sm font-bold tracking-tight text-[#18181B] dark:text-foreground">
                  {stack.label}
                </h3>
                <p className="text-xs text-[#585855] dark:text-muted-foreground">
                  {stack.subtitle}
                </p>
              </div>
              <span
                className={cn(
                  'rounded-full border px-2.5 py-0.5 text-[10px] font-mono font-semibold transition-colors',
                  isHovered
                    ? 'border-[#18181B] bg-[#E4CBF8] text-[#18181B]'
                    : 'border-[#D8D4C5] bg-[#FAF9EE] text-[#585855] dark:border-border dark:bg-card dark:text-muted-foreground'
                )}
              >
                {stack.cards.length} cards
              </span>
            </div>

            {/* Stacked Cards */}
            <div className="relative h-[260px] w-full">
              {stack.cards.slice(0, 3).map((card, idx) => {
                const Icon = card.icon
                const pose = isHovered
                  ? FAN_TRANSFORMS[idx] || FAN_TRANSFORMS[0]
                  : REST_TRANSFORMS[idx] || REST_TRANSFORMS[0]

                return (
                  <motion.div
                    key={card.id}
                    animate={{
                      x: pose.x,
                      y: pose.y,
                      rotate: pose.rotate,
                      scale: pose.scale,
                    }}
                    transition={{
                      type: 'spring',
                      stiffness: 260,
                      damping: 22,
                    }}
                    style={{ zIndex: pose.zIndex }}
                    className={cn(
                      'absolute inset-0 rounded-2xl border p-5 sm:p-6 shadow-md flex flex-col justify-between transition-colors duration-200',
                      isHovered
                        ? 'border-[#18181B] bg-[#FAF9EE] dark:border-foreground/50 dark:bg-card shadow-lg'
                        : 'border-[#D8D4C5] bg-[#FAF9EE] dark:border-border dark:bg-card'
                    )}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E4CBF8] border border-[#18181B] text-[#18181B]">
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="rounded-full border border-[#D8D4C5] bg-[#EFECE0] px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#585855] dark:border-border dark:bg-secondary dark:text-muted-foreground">
                          {card.badge}
                        </span>
                      </div>

                      <h4 className="text-base font-bold tracking-tight text-[#18181B] dark:text-foreground">
                        {card.title}
                      </h4>
                    </div>

                    <p className="text-xs sm:text-sm text-[#585855] dark:text-muted-foreground leading-relaxed line-clamp-3">
                      {card.description}
                    </p>
                  </motion.div>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default FanHover
