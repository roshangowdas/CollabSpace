'use client'

import React, { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from '@studio-freight/lenis'
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Kanban,
  Layers,
  MessageSquare,
  PenTool,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { Button } from '@/components/ui'

export interface ParallaxComponentProps {
  title?: string
  eyebrow?: string
  subtitle?: string
  ctaLabel?: string
  ctaHref?: string
}

export function ParallaxComponent({
  title = 'CollabSpace',
  eyebrow = 'COLLABSPACE FOR MODERN TEAMS',
  subtitle = 'Plan sprints, chat in real time, co-edit documents, and sketch ideas in one calm, connected workspace — built for teams that move fast.',
  ctaLabel = 'Get started free',
  ctaHref = '/register',
}: ParallaxComponentProps) {
  const parallaxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger)

    const triggerElement = parallaxRef.current?.querySelector('[data-parallax-layers]')
    let ctx: gsap.Context | undefined

    if (triggerElement) {
      ctx = gsap.context(() => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: triggerElement,
            start: '0% 0%',
            end: '100% 0%',
            scrub: 0,
          },
        })

        const layers = [
          { layer: '1', yPercent: 45 },
          { layer: '2', yPercent: 28 },
          { layer: '3', yPercent: 18 },
          { layer: '4', yPercent: -12 },
        ]

        layers.forEach((layerObj, idx) => {
          tl.to(
            triggerElement.querySelectorAll(`[data-parallax-layer="${layerObj.layer}"]`),
            {
              yPercent: layerObj.yPercent,
              ease: 'none',
            },
            idx === 0 ? undefined : '<'
          )
        })
      }, parallaxRef)
    }

    const lenis = new Lenis()
    lenis.on('scroll', ScrollTrigger.update)

    const updateLenis = (time: number) => {
      lenis.raf(time * 1000)
    }
    gsap.ticker.add(updateLenis)
    gsap.ticker.lagSmoothing(0)

    return () => {
      ctx?.revert()
      ScrollTrigger.getAll().forEach((st) => st.kill())
      gsap.ticker.remove(updateLenis)
      lenis.destroy()
    }
  }, [])

  const handleScrollToFeatures = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault()
    const el = document.querySelector('#features')
    if (el) el.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="parallax bg-background text-foreground border-b border-border" ref={parallaxRef}>
      <style>{parallaxCss}</style>

      <section className="parallax__header">
        <div data-parallax-layers className="parallax__layers">
          {/* Layer 1: Subtle warm architectural backdrop photo */}
          <img
            src="https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1800&q=80"
            loading="eager"
            width={1800}
            data-parallax-layer="1"
            alt=""
            className="parallax__layer-img"
          />

          {/* Soft editorial ivory & lavender radial wash for crisp legibility */}
          <div className="parallax__scrim" />

          {/* Layer 2: Floating parallax UI cards on wide desktop */}
          <div data-parallax-layer="2" className="hidden xl:block absolute inset-0 z-10 pointer-events-none">
            {/* Top-left floating Kanban card */}
            <div className="absolute top-10 left-6 2xl:left-12 w-60 rounded-2xl border border-border bg-card/95 backdrop-blur-md p-3.5 shadow-lg -rotate-2">
              <div className="flex items-center justify-between text-[11px] font-semibold text-foreground mb-2">
                <span className="inline-flex items-center gap-1.5">
                  <Kanban className="h-3.5 w-3.5 text-foreground" />
                  Sprint Q4
                </span>
                <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] text-brand-foreground">
                  In Progress
                </span>
              </div>
              <div className="space-y-1.5 text-[11px] text-muted-foreground">
                <div className="flex items-center gap-1.5 rounded-lg bg-background/80 px-2.5 py-1.5 border border-border/60">
                  <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0" />
                  <span className="truncate text-foreground font-medium">Auth &amp; OTP verification</span>
                </div>
                <div className="flex items-center gap-1.5 rounded-lg bg-background/80 px-2.5 py-1.5 border border-border/60">
                  <span className="h-2 w-2 rounded-full bg-amber-500 shrink-0" />
                  <span className="truncate">Realtime whiteboard sync</span>
                </div>
              </div>
            </div>

            {/* Right-side floating Chat card */}
            <div className="absolute top-1/2 -translate-y-1/2 right-6 2xl:right-12 w-64 rounded-2xl border border-border bg-card/95 backdrop-blur-md p-3.5 shadow-lg rotate-2">
              <div className="flex items-center justify-between text-[11px] font-semibold text-foreground mb-2">
                <span className="inline-flex items-center gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5 text-foreground" />
                  #product-launch
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  6 online
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                <strong className="text-foreground">Maya:</strong> CRDT spec is live—ready for sprint review!
              </p>
            </div>
          </div>

          {/* Layer 3: Main Hero Content (Centered & Above the Fold) */}
          <div data-parallax-layer="3" className="relative z-20 max-w-2xl mx-auto px-4 sm:px-8 py-16 md:py-24 text-center space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-brand px-4 py-1.5 text-xs font-semibold tracking-wider uppercase text-brand-foreground border border-foreground/15 shadow-sm">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{eyebrow}</span>
            </div>

            <h1 className="font-editorial text-5xl sm:text-7xl md:text-[84px] tracking-tight leading-[0.95] text-foreground">
              {title}
            </h1>

            <p className="font-editorial text-xl sm:text-2xl text-muted-foreground">
              Don&apos;t juggle tools, just ship together.
            </p>

            <p className="text-sm sm:text-base md:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              {subtitle}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link to={ctaHref}>
                <Button size="lg" variant="brand" rightIcon={ArrowRight} className="rounded-lg px-7 shadow-sm">
                  {ctaLabel}
                </Button>
              </Link>
              <a href="#features" onClick={handleScrollToFeatures}>
                <Button
                  size="lg"
                  variant="outline"
                  className="rounded-lg border-border bg-card/90 text-foreground hover:bg-secondary"
                >
                  Explore features
                </Button>
              </a>
            </div>

            {/* Compact Module Strip */}
            <div className="pt-4 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
              {[
                { icon: Kanban, label: 'Sprint Kanban' },
                { icon: MessageSquare, label: 'Team Chat' },
                { icon: FileText, label: 'CRDT Docs' },
                { icon: PenTool, label: 'Whiteboards' },
                { icon: ShieldCheck, label: 'PostgreSQL RLS' },
              ].map((pill) => {
                const Icon = pill.icon
                return (
                  <span
                    key={pill.label}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/90 px-3.5 py-1.5 text-xs font-medium text-foreground shadow-sm"
                  >
                    <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>{pill.label}</span>
                  </span>
                )
              })}
            </div>
          </div>

          {/* Layer 4: Floating subtle workspace preview card bottom-left */}
          <div data-parallax-layer="4" className="hidden xl:block absolute inset-0 z-10 pointer-events-none">
            <div className="absolute bottom-10 left-8 2xl:left-14 w-56 rounded-2xl border border-border bg-card/95 backdrop-blur-md p-3.5 shadow-lg rotate-2">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-foreground mb-1.5">
                <div className="flex h-6 w-6 items-center justify-center rounded-md bg-brand text-brand-foreground">
                  <Layers className="h-3.5 w-3.5" />
                </div>
                <span>Architecture.md</span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-snug">
                3 collaborators editing live with zero merge conflicts.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default ParallaxComponent

const parallaxCss = `
.parallax {
  width: 100%;
  position: relative;
  overflow: hidden;
}

.parallax__header {
  position: relative;
  width: 100%;
  min-height: 82svh;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background-color: hsl(var(--background));
}

.parallax__layers {
  position: relative;
  width: 100%;
  min-height: 82svh;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.parallax__layer-img {
  position: absolute;
  inset: -10% 0 0 0;
  width: 100%;
  height: 120%;
  object-fit: cover;
  opacity: 0.24;
  filter: saturate(0.7);
  pointer-events: none;
  will-change: transform;
}

.parallax__scrim {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background: radial-gradient(
    ellipse 78% 72% at 50% 48%,
    hsl(var(--background) / 0.72) 0%,
    hsl(var(--background) / 0.92) 70%,
    hsl(var(--background)) 100%
  );
}
`
