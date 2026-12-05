import React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Check,
  MessageSquare,
  Kanban,
  FileText,
  Shield,
  Users
} from 'lucide-react'
import { Button } from '@/components/ui'

export function HeroSection() {
  const handleScrollToFeatures = (e) => {
    e.preventDefault()
    const element = document.querySelector('#features')
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <section className="relative overflow-hidden pt-10 pb-16 md:pt-16 md:pb-24 bg-[#FAF9EE]">
      <div className="max-w-6xl mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Editorial Column */}
          <div className="lg:col-span-6 space-y-6 text-left">
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6B6B68]"
            >
              COLLABSPACE FOR MODERN TEAMS
            </motion.p>

            {/* Two-tone Editorial Serif Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.05 }}
              className="font-editorial text-5xl sm:text-6xl md:text-[68px] tracking-tight leading-[0.98]"
            >
              <span className="block text-[#6B6B68]">Don&apos;t juggle tools,</span>
              <span className="block text-[#18181B]">just ship together</span>
            </motion.h1>

            {/* Clean Editorial Subcopy */}
            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.1 }}
              className="text-base sm:text-lg text-[#3F3F3C] max-w-lg leading-relaxed"
            >
              Your sprints, team chat, CRDT documents, and whiteboards become one calm,
              real-time workspace — wherever your team works.
            </motion.p>

            {/* Signature Lavender CTA + Pill Proof Bar */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.15 }}
              className="space-y-4 pt-1"
            >
              <div className="flex flex-wrap items-center gap-3">
                <Link to="/register">
                  <Button size="lg" variant="brand" rightIcon={ArrowRight} className="rounded-lg px-6">
                    Get started free
                  </Button>
                </Link>

                <a href="#features" onClick={handleScrollToFeatures}>
                  <Button
                    size="lg"
                    variant="outline"
                    className="rounded-lg border-[#D8D4C5] bg-[#EFECE0]/70 text-[#18181B] hover:bg-[#EFECE0]"
                  >
                    Explore features
                  </Button>
                </a>
              </div>
            </motion.div>
          </div>

          {/* Right Dark Device / Workspace Card Showcase */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.15 }}
            className="lg:col-span-6 flex justify-center lg:justify-end"
          >
            <div className="relative w-full max-w-md rounded-[28px] bg-[#111312] text-[#FAF9EE] p-5 sm:p-6 shadow-[0_24px_60px_rgba(24,24,27,0.28)] border border-[#27272A]">
              {/* Top Status Bar */}
              <div className="flex items-center justify-between text-[11px] font-medium text-[#A1A1AA] pb-4 border-b border-white/10">
                <span className="flex items-center gap-2 text-[#FAF9EE] font-semibold">
                  <span className="h-2 w-2 rounded-full bg-[#E4CBF8]" />
                  Engineering Sprint #14
                </span>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-[#E4CBF8]">
                  LIVE SYNC
                </span>
              </div>

              {/* Simulated Workspace Feed + Kanban Cards */}
              <div className="space-y-3 py-4">
                <div className="rounded-xl bg-[#1A1D1B] border border-white/10 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#FAF9EE] flex items-center gap-1.5">
                      <MessageSquare className="h-3.5 w-3.5 text-[#E4CBF8]" />
                      #product-launch
                    </span>
                    <span className="text-[#71717A] font-mono">just now</span>
                  </div>
                  <p className="text-xs text-[#D4D4D8] leading-relaxed">
                    Just shipped the real-time CRDT editor and brute-force auth guard. Everything looks crisp on production.
                  </p>
                </div>

                <div className="rounded-xl bg-[#1A1D1B] border border-white/10 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#FAF9EE] flex items-center gap-1.5">
                      <Kanban className="h-3.5 w-3.5 text-[#E4CBF8]" />
                      Sprint Board • In Review
                    </span>
                    <span className="text-[10px] font-mono text-emerald-400">3/3 checks</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#E4E4E7] bg-white/5 rounded-lg px-3 py-2">
                    <span className="truncate">CS-104 • Row Level Security Audit</span>
                    <span className="shrink-0 text-[10px] px-2 py-0.5 rounded bg-[#E4CBF8] text-[#18181B] font-semibold">
                      Done
                    </span>
                  </div>
                </div>
              </div>

              {/* Signature Lavender + Ivory Floating Action Pill */}
              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-2 text-[11px] text-[#A1A1AA]">
                  <Users className="h-3.5 w-3.5 text-[#E4CBF8]" />
                  <span>4 teammates active</span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#E4CBF8] text-[#18181B] shadow-md">
                    <FileText className="h-4 w-4" />
                  </span>
                  <span className="inline-flex h-9 px-4 items-center justify-center rounded-full bg-[#E4CBF8] text-[#18181B] font-mono text-xs font-bold shadow-md">
                    |||| 24ms
                  </span>
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#FAF9EE] text-[#18181B] shadow-md">
                    <Check className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
