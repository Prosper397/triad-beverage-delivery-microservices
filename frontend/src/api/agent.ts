import type {
  Coordonnees,
  Depot,
  GeocodeResult,
  Livraison,
  ObjectifsAgent,
  ProduitBase,
  Profil,
  RoutePayload,
  RouteResult,
  SaisieVentePayload,
} from '@/types'

import { agentApi } from './clients'
import { createRequests, type OptionsLecture, type OptionsRequete } from './requests'

const { get, post } = createRequests(agentApi)

/** Endpoints exposés par microservice-agent. */
export const agentApiRoutes = {
  me: (options?: OptionsLecture) => get<Profil>('/me', options),
  objectifs: (options?: OptionsLecture) => get<ObjectifsAgent>('/objectifs', options),
  tournee: (options?: OptionsLecture) => get<Livraison[]>('/tournee', options),
  /** Triées par proximité du dépôt quand la position de l'agent est connue. */
  disponibles: (position: Coordonnees | null, options?: OptionsLecture) =>
    get<Livraison[]>(
      position
        ? `/livraisons/disponibles?latitude=${position.latitude}&longitude=${position.longitude}`
        : '/livraisons/disponibles',
      options,
    ),
  terminees: (options?: OptionsLecture) => get<Livraison[]>('/livraisons/terminees', options),
  prendre: (id: number) => post<Livraison>(`/livraisons/${id}/prendre`),
  livrer: (id: number, latitude: number, longitude: number) =>
    post<Livraison>(`/livraisons/${id}/livrer?latitude=${latitude}&longitude=${longitude}`),
  creerVente: (payload: SaisieVentePayload) => post<Livraison>('/ventes', payload),
  mesVentes: (options?: OptionsLecture) => get<Livraison[]>('/mes-ventes', options),
  produits: (options?: OptionsLecture) => get<ProduitBase[]>('/produits', options),
  pointsDepot: (options?: OptionsLecture) => get<Depot[]>('/points-depot', options),
  geocode: (q: string, options?: OptionsLecture) =>
    get<GeocodeResult>(`/api/v1/geocode?q=${encodeURIComponent(q)}`, options),
  route: (payload: RoutePayload, options?: OptionsRequete) =>
    post<RouteResult>('/api/v1/route', payload, options),
}
