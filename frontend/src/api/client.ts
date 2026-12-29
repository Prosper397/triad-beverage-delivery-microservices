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
import { createRequests, type OptionsLecture, type OptionsRequete } from './requests'

const { get, post } = createRequests(clientApi)

/** Endpoints exposés par microservice-client. */
export const clientApiRoutes = {
  me: (options?: OptionsLecture) => get<Profil>('/me', options),
  produits: (options?: OptionsLecture) => get<Produit[]>('/produits', options),
  pointsDepot: (options?: OptionsLecture) => get<Depot[]>('/points-depot', options),
  distanceCheck: (payload: DistancePayload) => post<DistanceResult>('/distance/check', payload),
  creerCommande: (payload: CommandePayload) => post<CommandeCreee>('/commandes', payload),
  mesCommandes: (options?: OptionsLecture) => get<Commande[]>('/mes-commandes', options),
  geocode: (q: string, options?: OptionsLecture) =>
    get<GeocodeResult>(`/api/v1/geocode?q=${encodeURIComponent(q)}`, options),
  route: (payload: RoutePayload, options?: OptionsRequete) =>
    post<RouteResult>('/api/v1/route', payload, options),
}
