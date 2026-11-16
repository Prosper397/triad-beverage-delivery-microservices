import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'

import { useAuth } from './useAuth'
import type { Role } from './types'

interface RequireRoleProps {
  roles: readonly Role[]
  children?: ReactNode
}

/**
 * Garde de routes : redirige vers /login si la session est absente,
 * vers /unauthorized si le rôle ne correspond pas.
 */
export function RequireRole({ roles, children }: RequireRoleProps) {
  const { status, user } = useAuth()
  const location = useLocation()

  if (status === 'anonymous') {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    )
  }

  if (!user || !roles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />
  }

  return children ?? <Outlet />
}
