import React, { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  LayoutDashboard,
  Users,
  Building2,
  FolderKanban,
  Activity,
  ShieldAlert,
  Settings,
  ShieldCheck,
  Menu,
  X,
  ArrowLeft,
  LogOut,
  Lock,
  Mail,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { verifySuperAdminAccess } from '@/services/superAdmin'
import { AuthCooldownBanner } from '@/components/auth'
import {
  SuperAdminOverview,
  SuperAdminUsers,
  SuperAdminWorkspaces,
  SuperAdminProjects,
  SuperAdminActivity,
  SuperAdminSecurity,
  SuperAdminSettings,
} from '@/components/superadmin'
import { Button, Badge, Input, Label, Skeleton } from '@/components/ui'

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'workspaces', label: 'Workspaces', icon: Building2 },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'activity', label: 'Platform Activity', icon: Activity },
  { id: 'security', label: 'Security', icon: ShieldAlert },
  { id: 'settings', label: 'Settings', icon: Settings },
]

export function SuperAdminPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialTab = searchParams.get('tab') || 'overview'
  const [activeTab, setActiveTab] = useState(initialTab)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const { user, isAuthenticated, isLoading: authLoading, login, logout } = useAuth()
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [loginCooldown, setLoginCooldown] = useState(0)
  const [isLoggingIn, setIsLoggingIn] = useState(false)

  const handlePlatformOwnerLogin = async (e) => {
    e.preventDefault()
    setLoginError('')
    setIsLoggingIn(true)
    try {
      await login(loginEmail.trim().toLowerCase(), loginPassword)
      const res = await retryVerify()
      if (res?.isError || !res?.data?.authorized) {
        setLoginError('Access Denied: Only the verified Platform Owner account can access the Admin Dashboard.')
      }
    } catch (err) {
      setLoginError(err?.message || 'Invalid email or password.')
      if (err?.retryAfterSeconds > 0) {
        setLoginCooldown(err.retryAfterSeconds)
      }
    } finally {
      setIsLoggingIn(false)
    }
  }

  const {
    data: accessData,
    isLoading: verifyingAccess,
    isError: accessDenied,
    error: accessError,
    refetch: retryVerify,
  } = useQuery({
    queryKey: ['super-admin', 'verify-access', user?.id],
    queryFn: verifySuperAdminAccess,
    enabled: Boolean(isAuthenticated && user?.id),
    retry: false,
  })

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId)
    setSearchParams({ tab: tabId })
    setMobileMenuOpen(false)
  }

  if (authLoading || (isAuthenticated && verifyingAccess)) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-3 text-center">
          <Skeleton className="h-10 w-10 rounded-xl mx-auto" />
          <Skeleton className="h-5 w-48 mx-auto" />
          <Skeleton className="h-4 w-64 mx-auto" />
        </div>
      </div>
    )
  }

  if (!isAuthenticated || accessDenied || !accessData?.authorized) {
    const isUnauthorizedSession = isAuthenticated && (accessDenied || !accessData?.authorized)
    const status = accessError?.status
    const bannerError = loginError || ''

    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 sm:p-8 space-y-5 shadow-sm">
          <div className="text-center space-y-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-foreground">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-bold text-foreground">Platform Owner Sign In</h1>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Restricted exclusively to the verified CollabSpace Platform Owner account.
            </p>
          </div>

          <AuthCooldownBanner
            error={bannerError}
            retryAfterSeconds={loginCooldown}
            onCooldownEnd={() => {
              setLoginCooldown(0)
              setLoginError('')
            }}
          />

          <form onSubmit={handlePlatformOwnerLogin} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="admin-login-email">Platform Owner Email</Label>
              <Input
                id="admin-login-email"
                type="email"
                required
                autoComplete="email"
                placeholder="Enter Platform Owner email"
                leftIcon={Mail}
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                disabled={isLoggingIn || loginCooldown > 0}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-login-password">Password</Label>
              <Input
                id="admin-login-password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••"
                leftIcon={Lock}
                allowPasswordToggle
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                disabled={isLoggingIn || loginCooldown > 0}
              />
            </div>

            <Button
              type="submit"
              variant="brand"
              className="w-full"
              isLoading={isLoggingIn}
              disabled={loginCooldown > 0}
            >
              Sign In to Admin Dashboard
            </Button>
          </form>

          <div className="flex items-center justify-between pt-1">
            <Link to="/dashboard">
              <Button variant="ghost" size="sm" leftIcon={ArrowLeft}>
                Back to Workspace
              </Button>
            </Link>
            {isUnauthorizedSession && status !== 403 && (
              <Button variant="outline" size="sm" onClick={() => retryVerify()}>
                Retry Verification
              </Button>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col border-r border-border bg-card shrink-0">
        <div className="h-14 px-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-foreground text-background flex items-center justify-center">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-bold leading-none">CollabSpace</p>
              <p className="text-[10px] text-muted-foreground font-mono">Platform Owner</p>
            </div>
          </div>
          <Badge variant="secondary" className="text-[10px]">SUPER ADMIN</Badge>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = activeTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-brand text-brand-foreground border border-[#18181B] font-semibold'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="p-3 border-t border-border space-y-2 text-xs">
          <div className="px-2 py-1.5 rounded-lg bg-muted/40">
            <p className="font-semibold truncate">{accessData.admin?.email || user?.email}</p>
            <p className="text-[10px] text-muted-foreground">Verified Server Role</p>
          </div>
          <div className="flex gap-1.5">
            <Link to="/dashboard" className="flex-1">
              <Button variant="outline" size="xs" className="w-full" leftIcon={ArrowLeft}>
                App
              </Button>
            </Link>
            <Button variant="ghost" size="xs" onClick={logout} leftIcon={LogOut}>
              Sign Out
            </Button>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden sticky top-0 z-30 h-14 px-4 border-b border-border bg-card flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4" />
          <span className="font-bold text-sm">Platform Super Admin</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="p-2 rounded-md hover:bg-muted"
          aria-label="Toggle admin navigation"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-b border-border bg-card p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium ${
                  activeTab === item.id ? 'bg-brand text-brand-foreground border border-[#18181B]' : 'text-muted-foreground'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            )
          })}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
        {activeTab === 'overview' && <SuperAdminOverview />}
        {activeTab === 'users' && <SuperAdminUsers />}
        {activeTab === 'workspaces' && <SuperAdminWorkspaces />}
        {activeTab === 'projects' && <SuperAdminProjects />}
        {activeTab === 'activity' && <SuperAdminActivity />}
        {activeTab === 'security' && <SuperAdminSecurity />}
        {activeTab === 'settings' && <SuperAdminSettings />}
      </main>
    </div>
  )
}

export default SuperAdminPage
