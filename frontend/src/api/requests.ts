import type { AxiosInstance } from 'axios'

import { ApiError, NetworkError } from './errors'
import { readToken } from './session'

const NOUVELLES_TENTATIVES = 2
const DELAI_BASE_MS = 400

export interface OptionsRequete {
  signal?: AbortSignal
}

export interface OptionsLecture extends OptionsRequete {
  timeout?: number
}

export interface Requests {
  get: <T>(path: string, options?: OptionsLecture) => Promise<T>
  post: <T>(path: string, payload?: unknown, options?: OptionsRequete) => Promise<T>
  put: <T>(path: string, payload: unknown) => Promise<T>
  remove: (path: string) => Promise<void>
  /** Les prochaines lectures repartent du serveur, même si une est en cours. */
  invalidate: () => void
}

/** Lecture en vol, partagée par tous ceux qui demandent la même donnée. */
interface LecturePartagee {
  promesse: Promise<unknown>
  demandeurs: number
  controleur: AbortController
}

/** Coupure ou serveur saturé : un nouvel essai peut réussir. */
function estPassager(erreur: unknown): boolean {
  if (erreur instanceof NetworkError) return !erreur.delaiDepasse && navigator.onLine
  return erreur instanceof ApiError && erreur.status >= 500
}

/** Attente exponentielle, avec une part de hasard pour ne pas relancer tout en même temps. */
function attendre(tentative: number, signal: AbortSignal): Promise<void> {
  const delai = DELAI_BASE_MS * 2 ** tentative * (0.5 + Math.random())
  return new Promise((resolve, reject) => {
    const minuteur = window.setTimeout(resolve, delai)
    signal.addEventListener('abort', () => {
      window.clearTimeout(minuteur)
      reject(signal.reason)
    })
  })
}

/**
 * Appels d'un microservice. Chaque service n'a que quatre connexions à la base :
 * - deux lectures identiques simultanées partagent la même requête, annulée
 *   seulement quand plus personne ne l'attend ;
 * - une lecture échouée pour une raison passagère est relancée deux fois au plus.
 * Les écritures ne sont jamais relancées, pour ne pas créer de doublon.
 */
export function createRequests(api: AxiosInstance): Requests {
  const enVol = new Map<string, LecturePartagee>()
  const invalidate = () => enVol.clear()

  async function lire<T>(path: string, signal: AbortSignal, timeout?: number): Promise<T> {
    for (let tentative = 0; ; tentative += 1) {
      try {
        return (await api.get<T>(path, { signal, timeout })).data
      } catch (erreur) {
        if (tentative >= NOUVELLES_TENTATIVES || !estPassager(erreur)) throw erreur
        await attendre(tentative, signal)
      }
    }
  }

  function demarrer(cle: string, path: string, timeout?: number): LecturePartagee {
    const controleur = new AbortController()
    const lecture: LecturePartagee = {
      controleur,
      demandeurs: 0,
      promesse: lire(path, controleur.signal, timeout).finally(() => {
        if (enVol.get(cle) === lecture) enVol.delete(cle)
      }),
    }
    // Chaque demandeur traite l'échec ; sans demandeur, il n'intéresse personne.
    lecture.promesse.catch(() => undefined)
    enVol.set(cle, lecture)
    return lecture
  }

  function get<T>(path: string, { signal, timeout }: OptionsLecture = {}): Promise<T> {
    // Le jeton fait partie de la clé : jamais de partage entre deux comptes.
    const cle = `${readToken() ?? ''} ${path}`
    const lecture = enVol.get(cle) ?? demarrer(cle, path, timeout)
    lecture.demandeurs += 1
    if (!signal) return lecture.promesse as Promise<T>

    return new Promise<T>((resolve, reject) => {
      const abandonner = () => {
        reject(signal.reason)
        lecture.demandeurs -= 1
        // Laisse au demandeur le temps de relancer la même lecture.
        queueMicrotask(() => {
          if (lecture.demandeurs > 0) return
          if (enVol.get(cle) === lecture) enVol.delete(cle)
          lecture.controleur.abort()
        })
      }
      if (signal.aborted) return abandonner()
      signal.addEventListener('abort', abandonner, { once: true })
      ;(lecture.promesse as Promise<T>)
        .then(resolve, reject)
        .finally(() => signal.removeEventListener('abort', abandonner))
    })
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
    post: (path, payload, options) => ecrire(api.post(path, payload, options)),
    put: (path, payload) => ecrire(api.put(path, payload)),
    remove: (path) => ecrire<void>(api.delete(path)),
    invalidate,
  }
}
