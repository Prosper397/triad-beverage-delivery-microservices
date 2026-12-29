import type { AuthSession, Role } from '@/types'

const ROLES: readonly Role[] = ['client', 'agent', 'manager']

interface JwtPayload {
  sub?: string
  role?: string
  exp?: number
}

/** Décode le payload d'un JWT sans vérifier la signature (la vérification est côté API). */
function decodePayload(token: string): JwtPayload | null {
  const [, corps, signature] = token.split('.')
  if (!corps || !signature) return null

  try {
    const base64 = corps.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
    const bytes = Uint8Array.from(atob(padded), (char) => char.charCodeAt(0))
    return JSON.parse(new TextDecoder().decode(bytes)) as JwtPayload
  } catch {
    return null
  }
}

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value)
}

/** Construit la session locale à partir d'un JWT ; renvoie null si le jeton est inutilisable. */
export function sessionFromToken(token: string): AuthSession | null {
  if (!token) return null

  const payload = decodePayload(token)
  if (!payload?.sub || !isRole(payload.role)) return null
  if (typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now()) return null

  return { token, user: { id: payload.sub, role: payload.role } }
}
