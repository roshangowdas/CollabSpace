import React from 'react'
import { useSEO } from '@/hooks'
import { ParallaxComponent } from '@/components/ui/parallax-scrolling'
import {
  LandingNavbar,
  InteractivePlatformShowcase,
  FeatureOverview,
  HowItWorks,
  CollaborationBenefits,
  PricingSection,
  FAQSection,
  LandingFooter
} from '@/components/landing'

export function HomePage() {
  useSEO({
    title: 'CollabSpace — The Real-Time Team Operating System',
    description:
      'Consolidate your fragmented stack. CollabSpace combines tactile sprint Kanban decks, real-time team channels, CRDT collaborative docs, infinite whiteboards, and 100% PostgreSQL RLS security.',
    canonicalPath: '/',
  })

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground selection:bg-brand/20 selection:text-brand">
      {/* 1. Navbar with logo and navigation */}
      <LandingNavbar />

      <main className="flex-1">
        {/* 2. CollabSpace Parallax Hero */}
        <ParallaxComponent
          title="CollabSpace"
          eyebrow="COLLABSPACE FOR MODERN TEAMS"
          subtitle="Plan sprints, chat in real time, co-edit documents, and sketch ideas in one calm, connected workspace — built for teams that move fast."
          ctaLabel="Get started free"
          ctaHref="/register"
        />

        {/* 3. Live Telemetry, Interactive Workspace Explorer & Security Pillars */}
        <InteractivePlatformShowcase />

        {/* 5. Feature overview */}
        <FeatureOverview />

        {/* 7. How It Works */}
        <HowItWorks />

        {/* 8. Collaboration benefits */}
        <CollaborationBenefits />

        {/* 9. Pricing section with clearly labelled sample plans */}
        <PricingSection />

        {/* 10. FAQ section */}
        <FAQSection />
      </main>

      {/* 11. Footer */}
      <LandingFooter />
    </div>
  )
}

export default HomePage
