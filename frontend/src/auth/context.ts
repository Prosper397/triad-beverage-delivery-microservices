import { createContext } from 'react'

import type { AuthSession, AuthStatus, AuthUser } from './types'

export interface AuthContextValue {
  status: AuthStatus
  token: string | null
  user: AuthUser | null
  /** Enregistre un JWT obtenu après /auth/login (+ 2FA) et ouvre la session locale. */
  signIn: (token: string) => AuthSession
  signOut: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
