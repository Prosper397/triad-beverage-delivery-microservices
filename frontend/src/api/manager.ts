import type {
  AgentGestion,
  Annulation,
  Assignation,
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
  StockGestion,
  StockPayload,
} from '@/types'

import { managerApi } from './clients'
import { createRequests, type OptionsLecture } from './requests'

const { get, post, put, remove, invalidate } = createRequests(managerApi)

/** Endpoints de l'administration manager, exposés par microservice-manager. */
export const managerApiRoutes = {
  /** À appeler quand un autre utilisateur a modifié les données. */
  invalidate,
  me: (options?: OptionsLecture) => get<Profil>('/me', options),
  summary: (options?: OptionsLecture) => get<DashboardSummary>('/dashboard/summary', options),
  salesLast7Days: (options?: OptionsLecture) => get<DailySales[]>('/ventes/7jours', options),
  beverageSplit: (options?: OptionsLecture) =>
    get<BeverageSplit[]>('/repartition-boissons', options),
  profitableDepots: (options?: OptionsLecture) =>
    get<ProfitableDepot[]>('/points-depot/rentables', options),
  // Requête la plus lente de l'API (détail de 200 livraisons) : délai allongé.
  sales: (options?: OptionsLecture) => get<Sale[]>('/ventes', { ...options, timeout: 45_000 }),

  assigner: (livraisonId: number, agentId: number) =>
    post<Assignation>(`/livraisons/${livraisonId}/assigner`, { agent_id: agentId }),

  annulerLivraison: (livraisonId: number) => post<Annulation>(`/livraisons/${livraisonId}/annuler`),

  clients: (options?: OptionsLecture) => get<ClientGestion[]>('/clients', options),
  agents: (options?: OptionsLecture) => get<AgentGestion[]>('/agents', options),

  produits: (options?: OptionsLecture) => get<Produit[]>('/produits', options),
  creerProduit: (payload: ProduitPayload) => post<Produit>('/produits', payload),
  modifierProduit: (id: number, payload: ProduitPayload) =>
    put<Produit>(`/produits/${id}`, payload),
  supprimerProduit: (id: number) => remove(`/produits/${id}`),

  depots: (options?: OptionsLecture) => get<Depot[]>('/points-depot', options),
  creerDepot: (payload: DepotPayload) => post<Depot>('/points-depot', payload),
  modifierDepot: (id: number, payload: DepotPayload) => put<Depot>(`/points-depot/${id}`, payload),
  supprimerDepot: (id: number) => remove(`/points-depot/${id}`),

  stocks: (options?: OptionsLecture) => get<StockGestion[]>('/stocks', options),
  corrigerStock: (depotId: number, produitId: number, payload: StockPayload) =>
    put<StockGestion>(`/stocks/${depotId}/${produitId}`, payload),
  reapprovisionner: (depotId: number, produitId: number, quantite: number) =>
    post<StockGestion>(`/stocks/${depotId}/${produitId}/reapprovisionner`, { quantite }),

  parametres: (options?: OptionsLecture) => get<ParametresGestion>('/parametres', options),
  enregistrerParametres: (payload: ParametresGestion) =>
    put<ParametresGestion>('/parametres', payload),

  geocode: (q: string, options?: OptionsLecture) =>
    get<GeocodeResult>(`/api/v1/geocode?q=${encodeURIComponent(q)}`, options),
}
