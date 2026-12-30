import { PositionError } from '@/utils/geolocation'

/** Réponse d'erreur du serveur. `message` est toujours affichable à l'utilisateur. */
export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

/** Aucune réponse : coupure de connexion ou délai dépassé. */
export class NetworkError extends ApiError {
  readonly delaiDepasse: boolean

  constructor(message: string, delaiDepasse = false) {
    super(message, 0)
    this.name = 'NetworkError'
    this.delaiDepasse = delaiDepasse
  }
}

/** Saisie refusée par le serveur (422) : inutile de réessayer sans la corriger. */
export class ValidationError extends ApiError {
  /** Champs refusés, tels que nommés par l'API. */
  readonly champs: readonly string[]

  constructor(message: string, champs: readonly string[]) {
    super(message, 422)
    this.name = 'ValidationError'
    this.champs = champs
  }
}

export function getErrorMessage(erreur: unknown, secours: string): string {
  const affichable = erreur instanceof ApiError || erreur instanceof PositionError
  return affichable && erreur.message.trim() ? erreur.message : secours
}
