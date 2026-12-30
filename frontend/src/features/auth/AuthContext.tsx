import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import { AUTH_UNAUTHORIZED_EVENT } from '@/api/session'
import { clearToken, readToken, writeToken } from '@/api/session'
import type { AuthSession } from '@/types'

import { AuthContext, type AuthContextValue } from './context'
import { sessionFromToken } from './jwt'

function restoreSession(): AuthSession | null {
  const token = readToken()
  if (!token) return null

  const session = sessionFromToken(token)
  if (!session) clearToken()
  return session
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(restoreSession)

  const signOut = useCallback(() => {
    clearToken()
    setSession(null)
  }, [])

  const signIn = useCallback((token: string) => {
    const next = sessionFromToken(token)
    if (!next) {
      throw new Error('Jeton JWT invalide ou expiré.')
    }
    writeToken(token)
    setSession(next)
    return next
  }, [])

  useEffect(() => {
    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, signOut)
    return () => window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, signOut)
  }, [signOut])

  const value = useMemo<AuthContextValue>(
    () => ({
      status: session ? 'authenticated' : 'anonymous',
      token: session?.token ?? null,
      user: session?.user ?? null,
      signIn,
      signOut,
    }),
    [session, signIn, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
