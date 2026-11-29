import React from 'react'
import { Link } from 'react-router-dom'
import {
  Layers,
  Menu,
  Sun,
  Moon,
  User,
  Settings,
  LogOut,
  ChevronDown
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Tooltip } from '@/components/ui/Tooltip'
import { Avatar } from '@/components/ui/Avatar'
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel
} from '@/components/ui/DropdownMenu'
import { NotificationDropdown } from '@/components/notification'
import { useAuth } from '@/hooks/useAuth'

export function Header({ onMenuClick }) {
  const { isAuthenticated, user, profile, logout } = useAuth()
  const displayName = profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User'
  const userEmail = profile?.email || user?.email || 'user@collabspace.app'
  const avatarUrl = profile?.avatar_url || user?.user_metadata?.avatar_url || ''

  const toggleTheme = () => {
    document.documentElement.classList.toggle('dark')
  }

  return (
    <header className="sticky top-0 z-30 flex h-14 w-full items-center justify-between border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex items-center gap-3">
        {onMenuClick && (
          <button
            type="button"
            onClick={onMenuClick}
            className="md:hidden rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors cursor-pointer"
            aria-label="Toggle Sidebar"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}

        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg skeuo-button-orange text-white shadow-[0_2px_6px_rgba(232,54,13,0.35)] transition-transform group-hover:scale-105">
            <Layers className="h-4 w-4" />
          </div>
          <div className="flex flex-col">
            <span className="font-extrabold text-sm tracking-tight text-foreground leading-none">
              Collab<span className="text-[#FF4D2D]">Space</span>
            </span>
            <span className="text-[10px] text-muted-foreground font-mono font-medium">
              Tactile OS
            </span>
          </div>
        </Link>
      </div>

      <div className="flex items-center gap-2.5">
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

        {/* Real-time In-App Notification Dropdown */}
        <NotificationDropdown />

        {/* User Profile Option & Dropdown on Header */}
        {isAuthenticated && (
          <DropdownMenu
            align="right"
            trigger={
              <button
                type="button"
                className="flex items-center gap-2 p-1 pr-2 rounded-lg skeuo-button-tactile dark:skeuo-button-dark cursor-pointer transition-all hover:scale-[1.02]"
                title="Account Menu"
              >
                <Avatar
                  src={avatarUrl}
                  name={displayName}
                  size="xs"
                />
                <span className="text-xs font-semibold max-w-[90px] truncate text-foreground hidden sm:inline">
                  {displayName}
                </span>
                <ChevronDown className="h-3 w-3 text-muted-foreground hidden sm:inline" />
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
            <DropdownMenuSeparator />
            <DropdownMenuItem icon={LogOut} destructive onClick={logout}>
              Sign Out
            </DropdownMenuItem>
          </DropdownMenu>
        )}
      </div>
    </header>
  )
}

