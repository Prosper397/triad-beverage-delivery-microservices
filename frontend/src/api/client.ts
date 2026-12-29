import type {
  Commande,
  CommandeCreee,
  CommandePayload,
  Depot,
  DistancePayload,
  DistanceResult,
  GeocodeResult,
  Produit,
  Profil,
  RoutePayload,
  RouteResult,
} from '@/types'

import { clientApi } from './clients'
import { createRequests } from './requests'

const { get, post } = createRequests(clientApi)

/** Endpoints exposés par microservice-client. */
export const clientApiRoutes = {
  me: () => get<Profil>('/me'),
  produits: () => get<Produit[]>('/produits'),
  pointsDepot: () => get<Depot[]>('/points-depot'),
  distanceCheck: (payload: DistancePayload) =>
    post<DistanceResult>('/distance/check', payload),
  creerCommande: (payload: CommandePayload) =>
    post<CommandeCreee>('/commandes', payload),
  mesCommandes: () => get<Commande[]>('/mes-commandes'),
  geocode: (q: string) =>
    get<GeocodeResult>(`/api/v1/geocode?q=${encodeURIComponent(q)}`),
  route: (payload: RoutePayload) =>
    post<RouteResult>('/api/v1/route', payload),
}
