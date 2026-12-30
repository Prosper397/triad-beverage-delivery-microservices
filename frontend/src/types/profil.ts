import type { Role } from './auth'

/** Réponse de GET /me, identique dans les trois services. */
export interface Profil {
  id: number
  nom: string
  telephone: string
  role: Role
  deux_fa_actif: boolean
}
