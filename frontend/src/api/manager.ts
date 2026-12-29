import type {
  AgentGestion,
  BeverageSplit,
  ClientGestion,
  DailySales,
  DashboardSummary,
  Depot,
  DepotPayload,
  GeocodeResult,
  ParametresGestion,
  Produit,
  ProduitPayload,
  Profil,
  ProfitableDepot,
  Sale,
} from '@/types'

import { managerApi } from './clients'
import { createRequests } from './requests'

const { get, post, put, remove, invalidate } = createRequests(managerApi)

/** Endpoints de l'administration manager, exposés par microservice-manager. */
export const managerApiRoutes = {
  /** À appeler quand un autre utilisateur a modifié les données. */
  invalidate,
  me: () => get<Profil>('/me'),
  summary: () => get<DashboardSummary>('/dashboard/summary'),
  salesLast7Days: () => get<DailySales[]>('/ventes/7jours'),
  beverageSplit: () => get<BeverageSplit[]>('/repartition-boissons'),
  profitableDepots: () => get<ProfitableDepot[]>('/points-depot/rentables'),
  // Requête la plus lente de l'API (détail de 200 livraisons) : délai allongé.
  sales: () => get<Sale[]>('/ventes', 45_000),

  clients: () => get<ClientGestion[]>('/clients'),
  agents: () => get<AgentGestion[]>('/agents'),

  produits: () => get<Produit[]>('/produits'),
  creerProduit: (payload: ProduitPayload) =>
    post<Produit>('/produits', payload),
  modifierProduit: (id: number, payload: ProduitPayload) =>
    put<Produit>(`/produits/${id}`, payload),
  supprimerProduit: (id: number) => remove(`/produits/${id}`),

  depots: () => get<Depot[]>('/points-depot'),
  creerDepot: (payload: DepotPayload) =>
    post<Depot>('/points-depot', payload),
  modifierDepot: (id: number, payload: DepotPayload) =>
    put<Depot>(`/points-depot/${id}`, payload),
  supprimerDepot: (id: number) => remove(`/points-depot/${id}`),

  parametres: () => get<ParametresGestion>('/parametres'),
  enregistrerParametres: (payload: ParametresGestion) =>
    put<ParametresGestion>('/parametres', payload),

  geocode: (q: string) =>
    get<GeocodeResult>(`/api/v1/geocode?q=${encodeURIComponent(q)}`),
}
