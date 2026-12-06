import React, { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Layers,
  Menu,
  X,
  ArrowRight,
  User,
  Settings,
  LogOut,
  LayoutDashboard,
  ChevronDown
} from 'lucide-react'
import {
  Button,
  Badge,
  Tooltip,
  Avatar,
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel
} from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'

export function LandingNavbar() {
  const [isScrolled, setIsScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { isAuthenticated, isSuperAdmin, user, profile, logout } = useAuth()
  const location = useLocation()

  const displayName = profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User'
  const userEmail = profile?.email || user?.email || 'user@collabspace.app'
  const avatarUrl = profile?.avatar_url || user?.user_metadata?.avatar_url || ''

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const navLinks = [
    { label: 'Features', href: '#features' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Benefits', href: '#benefits' },
    { label: 'Pricing', href: '#pricing' },
    { label: 'FAQ', href: '#faq' },
  ]

  const handleScrollTo = (e, href) => {
    e.preventDefault()
    setMobileMenuOpen(false)
    const element = document.querySelector(href)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <header className="sticky top-0 z-50 w-full px-4 sm:px-8 pt-3 pb-2 pointer-events-none">
      <div
        className={`pointer-events-auto max-w-6xl mx-auto flex h-14 items-center justify-between px-4 sm:px-5 rounded-xl border transition-all duration-200 ${
          isScrolled
            ? 'bg-[#FAF9EE]/95 backdrop-blur-md border-[#D8D4C5] shadow-sm'
            : 'bg-[#FAF9EE]/90 backdrop-blur-sm border-[#E2DFD3]'
        }`}
      >
        {/* Left: Brand + Segmented Pill Switcher */}
        <div className="flex items-center gap-4">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#18181B] text-[#FAF9EE] transition-transform duration-200 group-hover:scale-105">
              <Layers className="h-4 w-4" />
            </div>
            <span className="font-bold text-base tracking-tight text-[#18181B]">
              CollabSpace
            </span>
          </Link>

          {/* Segmented Pill Nav */}
          <nav className="hidden md:flex items-center bg-[#EFECE0] p-1 rounded-lg border border-[#E2DFD3]/80">
            {navLinks.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={(e) => handleScrollTo(e, item.href)}
                className="px-3 py-1 rounded-md text-xs font-medium text-[#585855] transition-all hover:bg-[#FAF9EE] hover:text-[#18181B] cursor-pointer"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>

        {/* Action Controls (No theme toggle) */}
        <div className="hidden md:flex items-center gap-2.5">
          {isAuthenticated ? (
            <div className="flex items-center gap-2.5">
              <Link to="/dashboard">
                <Button size="sm" variant="brand">
                  Dashboard
                </Button>
              </Link>

              {/* User Profile Avatar & Dropdown Menu */}
              <DropdownMenu
                align="right"
                trigger={
                  <button
                    type="button"
                    className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#EFECE0] border border-[#D8D4C5] hover:border-[#18181B] cursor-pointer transition-all"
                    title="Account Menu"
                  >
                    <Avatar
                      src={avatarUrl}
                      name={isSuperAdmin ? 'Admin' : 'Account'}
                      size="xs"
                    />
                    <span className="text-xs font-semibold max-w-[100px] truncate text-[#18181B] hidden lg:inline">
                      {isSuperAdmin ? 'Admin Console' : 'Workspace'}
                    </span>
                    <ChevronDown className="h-3 w-3 text-[#6B6B68]" />
                  </button>
                }
              >
                <DropdownMenuLabel>
                  <div className="flex flex-col space-y-0.5">
                    <span className="font-semibold text-xs text-foreground truncate">
                      {isSuperAdmin ? 'Platform Admin' : 'Active Session'}
                    </span>
                    <span className="text-[10px] text-muted-foreground font-normal truncate">
                      Signed in
                    </span>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {isSuperAdmin ? (
                  <Link to="/admin">
                    <DropdownMenuItem icon={LayoutDashboard}>Admin Console</DropdownMenuItem>
                  </Link>
                ) : (
                  <>
                    <Link to="/profile">
                      <DropdownMenuItem icon={User}>My Profile</DropdownMenuItem>
                    </Link>
                    <Link to="/settings">
                      <DropdownMenuItem icon={Settings}>Account Settings</DropdownMenuItem>
                    </Link>
                    <Link to="/dashboard">
                      <DropdownMenuItem icon={LayoutDashboard}>Dashboard</DropdownMenuItem>
                    </Link>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem icon={LogOut} destructive onClick={logout}>
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenu>

              <Button size="sm" variant="outline" onClick={logout}>
                Sign Out
              </Button>
            </div>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm" className="text-[#585855] hover:text-[#18181B]">
                  Sign In
                </Button>
              </Link>

              <Link to="/register">
                <Button variant="brand" size="sm" rightIcon={ArrowRight}>
                  Get Started Free
                </Button>
              </Link>
            </>
          )}
        </div>

        {/* Mobile Hamburger Toggle */}
        <div className="md:hidden flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="rounded-md p-1.5 text-[#18181B] hover:bg-[#EFECE0] cursor-pointer"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b bg-background/95 backdrop-blur-md px-4 py-4 space-y-3 shadow-modal">
          <div className="space-y-1">
            {navLinks.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={(e) => handleScrollTo(e, item.href)}
                className="block py-2 text-sm font-medium text-foreground hover:text-brand"
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="pt-3 border-t border-border flex flex-col gap-2">
            {isAuthenticated ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2.5 p-2 rounded-lg skeuo-groove-inset-light dark:skeuo-groove-inset">
                  <Avatar src={avatarUrl} name={isSuperAdmin ? 'Admin' : 'Account'} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold truncate text-foreground">
                      {isSuperAdmin ? 'Admin Console' : 'Active Session'}
                    </p>
                    <p className="text-[10px] text-muted-foreground truncate">Signed in</p>
                  </div>
                </div>
                {isSuperAdmin ? (
                  <Link to="/admin" onClick={() => setMobileMenuOpen(false)} className="w-full block">
                    <Button size="sm" variant="skeuo-orange" className="w-full">
                      Admin Console
                    </Button>
                  </Link>
                ) : (
                  <>
                    <Link to="/profile" onClick={() => setMobileMenuOpen(false)} className="w-full block">
                      <Button size="sm" variant="skeuo" className="w-full" leftIcon={User}>
                        My Profile
                      </Button>
                    </Link>
                    <Link to="/settings" onClick={() => setMobileMenuOpen(false)} className="w-full block">
                      <Button size="sm" variant="outline" className="w-full" leftIcon={Settings}>
                        Account Settings
                      </Button>
                    </Link>
                    <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)} className="w-full block">
                      <Button size="sm" variant="skeuo-orange" className="w-full">
                        Dashboard
                      </Button>
                    </Link>
                  </>
                )}
                <Button size="sm" variant="outline" className="w-full" onClick={logout}>
                  Sign Out
                </Button>
              </div>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="w-full">
                  <Button variant="outline" size="sm" className="w-full">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register" onClick={() => setMobileMenuOpen(false)} className="w-full">
                  <Button variant="brand" size="sm" className="w-full" rightIcon={ArrowRight}>
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}

