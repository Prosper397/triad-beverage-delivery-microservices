import type { Role } from './types'

const STORAGE_KEY = 'triad.auth.2fa'

export interface TwoFactorChallenge {
  tempToken: string
  role: Role
  /** Route protégée initialement demandée, si présente. */
  redirectTo?: string
}

function isRole(value: unknown): value is Role {
  return value === 'client' || value === 'agent' || value === 'manager'
}

/** Conserve le défi 2FA le temps de la vérification (sessionStorage). */
export function saveTwoFactorChallenge(challenge: TwoFactorChallenge): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(challenge))
  } catch {
    // Stockage indisponible : la page /2fa renverra vers /login.
  }
}

export function readTwoFactorChallenge(): TwoFactorChallenge | null {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<TwoFactorChallenge>
    if (typeof parsed.tempToken !== 'string' || !isRole(parsed.role)) {
      return null
    }
    return {
      tempToken: parsed.tempToken,
      role: parsed.role,
      redirectTo:
        typeof parsed.redirectTo === 'string' ? parsed.redirectTo : undefined,
    }
  } catch {
    return null
  }
}

export function clearTwoFactorChallenge(): void {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Rien à faire si le stockage est inaccessible.
  }
}
