import type { AxiosInstance } from 'axios'

import { ApiError } from './errors'
import { readToken } from './session'

const DELAI_NOUVEL_ESSAI_MS = 800

/** Coupure, délai dépassé ou serveur saturé : un second essai peut réussir. */
function estPassager(erreur: unknown): boolean {
  return erreur instanceof ApiError && (erreur.status === 0 || erreur.status >= 500)
}

export interface Requests {
  get: <T>(path: string, timeout?: number) => Promise<T>
  post: <T>(path: string, payload?: unknown) => Promise<T>
  put: <T>(path: string, payload: unknown) => Promise<T>
  remove: (path: string) => Promise<void>
  /** Les prochaines lectures repartent du serveur, même si une est en cours. */
  invalidate: () => void
}

/**
 * Appels d'un microservice. Chaque service n'a que quatre connexions à la base :
 * - deux lectures identiques simultanées partagent la même requête ;
 * - une lecture échouée pour une raison passagère est relancée une seule fois.
 * Les écritures ne sont jamais relancées, pour ne pas créer de doublon.
 */
export function createRequests(api: AxiosInstance): Requests {
  const enCours = new Map<string, Promise<unknown>>()
  const invalidate = () => enCours.clear()

  async function lire<T>(path: string, timeout?: number): Promise<T> {
    const envoyer = async () => (await api.get<T>(path, { timeout })).data
    try {
      return await envoyer()
    } catch (erreur) {
      if (!estPassager(erreur)) throw erreur
      await new Promise((resolve) => window.setTimeout(resolve, DELAI_NOUVEL_ESSAI_MS))
      return envoyer()
    }
  }

  function get<T>(path: string, timeout?: number): Promise<T> {
    // Le jeton fait partie de la clé : jamais de partage entre deux comptes.
    const cle = `${readToken() ?? ''} ${path}`
    const existante = enCours.get(cle)
    if (existante) return existante as Promise<T>

    const requete = lire<T>(path, timeout).finally(() => {
      if (enCours.get(cle) === requete) enCours.delete(cle)
    })
    enCours.set(cle, requete)
    return requete
  }

  async function ecrire<T>(envoi: Promise<{ data: T }>): Promise<T> {
    try {
      return (await envoi).data
    } finally {
      invalidate()
    }
  }

  return {
    get,
    post: (path, payload) => ecrire(api.post(path, payload)),
    put: (path, payload) => ecrire(api.put(path, payload)),
    remove: (path) => ecrire<void>(api.delete(path)),
    invalidate,
  }
}
