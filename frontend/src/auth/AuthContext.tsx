import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import { AuthContext, type AuthContextValue } from './context'
import { AUTH_UNAUTHORIZED_EVENT } from './events'
import { sessionFromToken } from './jwt'
import { clearToken, readToken, writeToken } from './storage'
import type { AuthSession } from './types'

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
