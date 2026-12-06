import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { Skeleton } from '@/components/ui/Skeleton'

export function PublicOnlyRoute({ children }) {
  const { isAuthenticated, isLoading, isSuperAdmin } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Skeleton className="h-10 w-48 rounded-lg" />
      </div>
    )
  }

  if (isAuthenticated) {
    if (isSuperAdmin) {
      return <Navigate to="/admin" replace />
    }
    const from = location.state?.from?.pathname || '/dashboard'
    return <Navigate to={from} replace />
  }

  return children
}

