'use client'

import * as React from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Tooltip } from '@/components/ui/Tooltip'
import {
  Facebook,
  Instagram,
  Layers,
  Linkedin,
  Send,
  Twitter,
} from 'lucide-react'

function Footerdemo() {
  const [email, setEmail] = React.useState('')

  const scrollTo = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!href.startsWith('#')) return
    e.preventDefault()
    const el = document.querySelector(href)
    if (el) el.scrollIntoView({ behavior: 'smooth' })
  }

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = email.trim()
    if (!trimmed) {
      toast.error('Please enter your email address.')
      return
    }
    toast.success('Subscribed to CollabSpace updates!', {
      description: `We’ll send release notes and tips to ${trimmed}.`,
    })
    setEmail('')
  }

  return (
    <footer
      className="relative border-t border-border bg-background text-foreground transition-colors duration-300"
      role="contentinfo"
      aria-label="CollabSpace Site Footer"
    >
      <div className="container mx-auto max-w-6xl px-4 py-12 md:px-6 lg:px-8">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">
          {/* Newsletter Column */}
          <div className="relative">
            <Link to="/" className="mb-3 inline-flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand border border-foreground/15 text-brand-foreground">
                <Layers className="h-4 w-4" />
              </div>
              <span className="font-bold text-base tracking-tight">CollabSpace</span>
            </Link>
            <h2 className="mb-2 font-editorial text-2xl font-bold tracking-tight">
              Stay Connected
            </h2>
            <p className="mb-5 text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Join our newsletter for product updates, sprint tips, and release notes.
            </p>
            <form onSubmit={handleSubscribe} className="relative">
              <Input
                type="email"
                value={email}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
                placeholder="Enter your work email"
                className="pr-12 backdrop-blur-sm"
              />
              <Button
                type="submit"
                size="icon"
                variant="brand"
                className="absolute right-1 top-1 h-8 w-8 rounded-full transition-transform hover:scale-105"
              >
                <Send className="h-3.5 w-3.5" />
                <span className="sr-only">Subscribe</span>
              </Button>
            </form>
            <div className="pointer-events-none absolute -right-4 top-0 h-24 w-24 rounded-full bg-brand/30 blur-2xl" />
          </div>

          {/* Quick Links Column */}
          <div>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-foreground">
              Quick Links
            </h3>
            <nav className="space-y-2.5 text-sm text-muted-foreground">
              <Link to="/" className="block transition-colors hover:text-foreground">
                Home
              </Link>
              <a
                href="#features"
                onClick={(e) => scrollTo(e, '#features')}
                className="block transition-colors hover:text-foreground"
              >
                Features
              </a>
              <a
                href="#benefits"
                onClick={(e) => scrollTo(e, '#benefits')}
                className="block transition-colors hover:text-foreground"
              >
                Why CollabSpace
              </a>
              <a
                href="#pricing"
                onClick={(e) => scrollTo(e, '#pricing')}
                className="block transition-colors hover:text-foreground"
              >
                Pricing
              </a>
              <Link to="/login" className="block transition-colors hover:text-foreground">
                Sign In
              </Link>
            </nav>
          </div>

          {/* Contact Column */}
          <div>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-foreground">
              Contact Us
            </h3>
            <address className="space-y-2.5 text-sm not-italic text-muted-foreground">
              <p>CollabSpace Workspace HQ</p>
              <p>Bengaluru, India</p>
              <p>Support: support@collabspace.app</p>
              <div className="flex items-center gap-1.5 pt-1 text-xs text-emerald-600 dark:text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-medium">All systems operational</span>
              </div>
            </address>
          </div>

          {/* Social Column */}
          <div className="relative">
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-foreground">
              Follow Us
            </h3>
            <div className="flex flex-wrap gap-3">
              <Tooltip content="Follow us on Facebook">
                <Button variant="outline" size="icon" className="rounded-full" aria-label="Facebook">
                  <Facebook className="h-4 w-4" />
                </Button>
              </Tooltip>
              <Tooltip content="Follow us on Twitter">
                <Button variant="outline" size="icon" className="rounded-full" aria-label="Twitter">
                  <Twitter className="h-4 w-4" />
                </Button>
              </Tooltip>
              <Tooltip content="Follow us on Instagram">
                <Button variant="outline" size="icon" className="rounded-full" aria-label="Instagram">
                  <Instagram className="h-4 w-4" />
                </Button>
              </Tooltip>
              <Tooltip content="Connect with us on LinkedIn">
                <Button variant="outline" size="icon" className="rounded-full" aria-label="LinkedIn">
                  <Linkedin className="h-4 w-4" />
                </Button>
              </Tooltip>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Legal Links */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border pt-8 text-center md:flex-row">
          <p className="text-xs sm:text-sm text-muted-foreground">
            © {new Date().getFullYear()} CollabSpace. All rights reserved.
          </p>
          <nav className="flex flex-wrap justify-center gap-4 text-xs sm:text-sm text-muted-foreground">
            <Link to="/privacy" className="transition-colors hover:text-foreground">
              Privacy Policy
            </Link>
            <Link to="/terms" className="transition-colors hover:text-foreground">
              Terms of Service
            </Link>
            <Link to="/cookies" className="transition-colors hover:text-foreground">
              Cookie Policy
            </Link>
            <Link to="/refund" className="transition-colors hover:text-foreground">
              Refund Policy
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  )
}

export { Footerdemo }
export default Footerdemo
