import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'

import type { Role } from '@/types'

interface Reponse {
  statut?: number
  corps: unknown
  /** La réponse attend cette promesse. */
  apres?: Promise<void>
}

const reponses = new Map<string, Reponse>()
/** Requêtes reçues, au format « POST /client/auth/login ». */
export const recues: { cle: string; corps: unknown }[] = []

export function reinitialiserApi(): void {
  reponses.clear()
  recues.length = 0
}

export function quand(cle: string, reponse: Reponse): void {
  reponses.set(cle, reponse)
}

/** Adaptateur axios : une route non déclarée répond 404. */
export async function repondre(config: InternalAxiosRequestConfig): Promise<AxiosResponse> {
  const cle = `${config.method?.toUpperCase()} ${config.baseURL}${config.url}`
  recues.push({ cle, corps: config.data ? JSON.parse(String(config.data)) : null })
  const { statut = 200, corps, apres } = reponses.get(cle) ?? { statut: 404, corps: {} }
  await apres
  const response: AxiosResponse = {
    data: corps,
    status: statut,
    statusText: '',
    headers: {},
    config,
  }
  if (statut < 400) return response
  throw new AxiosError(`HTTP ${statut}`, undefined, config, null, response)
}

const partie = (valeur: object) => btoa(JSON.stringify(valeur))

/** Jeton lisible par l'application, valable une heure. */
export function jeton(role: Role): string {
  const exp = Math.floor(Date.now() / 1000) + 3600
  return `${partie({ alg: 'HS256' })}.${partie({ sub: '1', role, exp })}.signature`
}

export const COCA = { id: 1, nom: 'Coca-Cola 33cl', type: 'soda', prix: 400, image_url: null }
export const BISSAP = { id: 2, nom: 'Bissap 50cl', type: 'jus', prix: 500, image_url: null }

/** Lectures de l'espace client. */
export function preparerClient(): void {
  quand('GET /client/me', {
    corps: { id: 1, nom: 'Awa', telephone: '90000001', role: 'client', deux_fa_actif: false },
  })
  quand('GET /client/produits', { corps: [COCA, BISSAP] })
  quand('GET /client/points-depot', { corps: [] })
  quand('GET /client/mes-commandes', { corps: [] })
}
