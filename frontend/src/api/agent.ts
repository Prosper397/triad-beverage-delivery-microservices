import type {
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
import { createRequests } from './requests'

const { get, post } = createRequests(agentApi)

/** Endpoints exposés par microservice-agent. */
export const agentApiRoutes = {
  me: () => get<Profil>('/me'),
  objectifs: () => get<ObjectifsAgent>('/objectifs'),
  tournee: () => get<Livraison[]>('/tournee'),
  disponibles: () => get<Livraison[]>('/livraisons/disponibles'),
  terminees: () => get<Livraison[]>('/livraisons/terminees'),
  prendre: (id: number) => post<Livraison>(`/livraisons/${id}/prendre`),
  livrer: (id: number, latitude: number, longitude: number) =>
    post<Livraison>(`/livraisons/${id}/livrer?latitude=${latitude}&longitude=${longitude}`),
  creerVente: (payload: SaisieVentePayload) => post<Livraison>('/ventes', payload),
  mesVentes: () => get<Livraison[]>('/mes-ventes'),
  produits: () => get<ProduitBase[]>('/produits'),
  pointsDepot: () => get<Depot[]>('/points-depot'),
  geocode: (q: string) =>
    get<GeocodeResult>(`/api/v1/geocode?q=${encodeURIComponent(q)}`),
  route: (payload: RoutePayload) =>
    post<RouteResult>('/api/v1/route', payload),
}
