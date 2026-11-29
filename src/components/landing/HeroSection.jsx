import React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Sparkles,
  Zap,
  Shield,
  Layers,
  CheckCircle2,
  Users
} from 'lucide-react'
import { Button, Badge } from '@/components/ui'

export function HeroSection() {
  const handleScrollToFeatures = (e) => {
    e.preventDefault()
    const element = document.querySelector('#features')
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <section className="relative overflow-hidden pt-10 pb-16 md:pt-16 md:pb-24">
      {/* Background ambient lighting effects inspired by skeuomorphic analog aesthetics */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 pointer-events-none opacity-30 dark:opacity-20 blur-3xl -z-10 bg-gradient-to-b from-[#FF4D2D]/20 via-[#00B4D8]/10 to-transparent" />
      <div className="absolute top-1/4 left-1/3 w-72 h-72 rounded-full bg-[#00E5FF]/15 blur-[120px] pointer-events-none -z-10" />
      <div className="absolute top-1/3 right-1/4 w-80 h-80 rounded-full bg-[#FF4D2D]/15 blur-[140px] pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="flex flex-col items-center text-center space-y-6 max-w-4xl mx-auto">
          {/* Hardware Release Badge */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div className="inline-flex items-center gap-2 rounded-full skeuo-chassis-light dark:skeuo-chassis-dark px-4 py-1.5 text-xs font-semibold text-foreground shadow-subtle border border-black/10 dark:border-white/10 max-w-full justify-center">
              <span className="flex h-2.5 w-2.5 rounded-full skeuo-led-green animate-pulse shrink-0" />
              <span className="font-bold text-[#FF4D2D] shrink-0">CollabSpace 2.0</span>
              <span className="text-muted-foreground hidden xs:inline">•</span>
              <span className="text-muted-foreground truncate hidden xs:inline font-mono">The Tactile Real-Time Team Operating System</span>
            </div>
          </motion.div>

          {/* Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.05 }}
            className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight text-foreground leading-[1.08]"
          >
            Tactile Team Velocity.{' '}
            <span className="bg-gradient-to-r from-[#FF5A36] via-[#FF451A] to-[#E8360D] bg-clip-text text-transparent">
              One Shared Space.
            </span>
          </motion.h1>

          {/* Short product description */}
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.1 }}
            className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-2xl leading-relaxed"
          >
            Consolidate your fragmented stack. CollabSpace combines tactile sprint Kanban decks,
            real-time team channels, live collaborative docs, and enterprise role permissions into one high-velocity console.
          </motion.p>

          {/* Skeuomorphic Hardware Push Buttons: Get Started and Explore Features */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.15 }}
            className="flex flex-wrap items-center justify-center gap-4 pt-2"
          >
            <Link to="/register">
              <Button size="xl" variant="skeuo-orange" rightIcon={ArrowRight} className="shadow-[0_6px_16px_rgba(232,54,13,0.4)]">
                Get Started Free
              </Button>
            </Link>

            <a href="#features" onClick={handleScrollToFeatures}>
              <Button size="xl" variant="skeuo" className="shadow-[0_4px_12px_rgba(0,0,0,0.12)]">
                Explore Features
              </Button>
            </a>
          </motion.div>

          {/* Hardware Feature Value tags */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.2 }}
            className="flex flex-wrap items-center justify-center gap-6 pt-2 text-xs font-medium text-muted-foreground font-mono"
          >
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full skeuo-led-green" />
              <span>Sub-20ms WebSocket Presence</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full skeuo-led-blue" />
              <span>Conflict-Free Yjs CRDT Docs</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full skeuo-led-orange" />
              <span>Postgres RLS Security</span>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
export default HeroSection
