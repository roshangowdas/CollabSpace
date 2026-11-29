import React, { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Layers,
  Menu,
  X,
  Sun,
  Moon,
  ArrowRight,
  Sparkles,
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
  const { isAuthenticated, user, profile, logout } = useAuth()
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

  const toggleTheme = () => {
    document.documentElement.classList.toggle('dark')
  }

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-200 ${
        isScrolled
          ? 'bg-background/85 backdrop-blur-md border-b shadow-subtle'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto flex h-16 items-center justify-between px-4 sm:px-8">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl skeuo-button-orange text-white shadow-[0_3px_8px_rgba(232,54,13,0.4)] transition-transform duration-200 group-hover:scale-105">
            <Layers className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="font-extrabold text-lg tracking-tight text-foreground leading-none">
              Collab<span className="text-[#FF4D2D]">Space</span>
            </span>
            <span className="text-[10px] text-muted-foreground font-mono font-medium tracking-wide">
              Tactile OS
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-7 text-xs font-medium">
          {navLinks.map((item) => (
            <a
              key={item.label}
              href={item.href}
              onClick={(e) => handleScrollTo(e, item.href)}
              className="text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Action Controls */}
        <div className="hidden md:flex items-center gap-3">
          <Tooltip content="Toggle Theme">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={toggleTheme}
              aria-label="Toggle theme"
            >
              <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
              <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            </Button>
          </Tooltip>

          {isAuthenticated ? (
            <div className="flex items-center gap-2.5">
              <Link to="/dashboard">
                <Button size="sm" variant="skeuo-orange">
                  Dashboard
                </Button>
              </Link>

              {/* User Profile Avatar & Dropdown Menu */}
              <DropdownMenu
                align="right"
                trigger={
                  <button
                    type="button"
                    className="flex items-center gap-2 px-2 py-1 rounded-lg skeuo-button-tactile dark:skeuo-button-dark cursor-pointer transition-all hover:scale-[1.02]"
                    title="Account Menu"
                  >
                    <Avatar
                      src={avatarUrl}
                      name={displayName}
                      size="xs"
                    />
                    <span className="text-xs font-semibold max-w-[100px] truncate text-foreground hidden lg:inline">
                      {displayName}
                    </span>
                    <ChevronDown className="h-3 w-3 text-muted-foreground" />
                  </button>
                }
              >
                <DropdownMenuLabel>
                  <div className="flex flex-col space-y-0.5">
                    <span className="font-semibold text-xs text-foreground truncate">{displayName}</span>
                    <span className="text-[10px] text-muted-foreground font-normal truncate">{userEmail}</span>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <Link to="/profile">
                  <DropdownMenuItem icon={User}>My Profile</DropdownMenuItem>
                </Link>
                <Link to="/settings">
                  <DropdownMenuItem icon={Settings}>Account Settings</DropdownMenuItem>
                </Link>
                <Link to="/dashboard">
                  <DropdownMenuItem icon={LayoutDashboard}>Dashboard</DropdownMenuItem>
                </Link>
                <DropdownMenuSeparator />
                <DropdownMenuItem icon={LogOut} destructive onClick={logout}>
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenu>

              <Button size="sm" variant="skeuo" onClick={logout}>
                Sign Out
              </Button>
            </div>
          ) : (
            <>
              <Link to="/login">
                <Button variant="skeuo" size="sm">
                  Sign In
                </Button>
              </Link>

              <Link to="/register">
                <Button variant="skeuo-orange" size="sm" rightIcon={ArrowRight}>
                  Get Started
                </Button>
              </Link>
            </>
          )}
        </div>

        {/* Mobile Hamburger Toggle */}
        <div className="md:hidden flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={toggleTheme}
            aria-label="Toggle theme"
          >
            <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          </Button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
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
                  <Avatar src={avatarUrl} name={displayName} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold truncate text-foreground">{displayName}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{userEmail}</p>
                  </div>
                </div>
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

