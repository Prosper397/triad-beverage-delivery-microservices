import { managerApi } from './index'

export interface BestAgent {
  id: number
  nom: string
  livraisons: number
  chiffre_affaires: number
}

export interface DashboardSummary {
  chiffre_affaires_jour: number
  chiffre_affaires_7j: number
  evolution_7j_pct: number | null
  livraisons_jour: number
  livraisons_7j: number
  livraisons_en_cours: number
  meilleur_agent: BestAgent | null
  nombre_agents: number
  nombre_clients: number
}

export interface DailySales {
  jour: string
  chiffre_affaires: number
}

export interface BeverageSplit {
  produit: string
  quantite: number
}

export interface ProfitableDepot {
  id: number
  nom: string
  adresse: string | null
  chiffre_affaires: number
  nb_livraisons: number
}

export interface Sale {
  id: number
  date_heure: string | null
  statut: string
  montant_percu: number
  client_telephone: string
  agent: string | null
  point_depot: string | null
  adresse: string | null
  quantite: number
  latitude: number | null
  longitude: number | null
}

export interface ClientGestion {
  id: number
  nom: string
  telephone: string
  cree_le: string | null
  nb_commandes: number
  chiffre_affaires: number
  derniere_commande: string | null
}

export interface AgentGestion {
  id: number
  nom: string
  telephone: string
  ventes_livrees: number
  livraisons_en_cours: number
  chiffre_affaires: number
  derniere_livraison: string | null
}

export interface ProduitGestion {
  id: number
  nom: string
  type: string
  prix: number
  image_url: string | null
}

export interface DepotGestion {
  id: number
  nom: string
  adresse: string | null
  latitude: number
  longitude: number
}

export interface ParametresGestion {
  distance_max_km: number
  objectif_livraisons_jour: number
}

export interface ManagerProfil {
  id: number
  nom: string
  telephone: string
  role: string
  deux_fa_actif: boolean
}

export interface ProduitPayload {
  nom: string
  type: string
  prix: number
  image_url: string | null
}

export interface DepotPayload {
  nom: string
  adresse: string | null
  latitude: number
  longitude: number
}

export interface GeocodeResult {
  lat: number
  lon: number
  display_name: string
}

export interface ReverseGeocodeResult {
  lat: number
  lon: number
  display_name: string
}

export interface RoutePoint {
  lat: number
  lon: number
}

export interface RouteGeometry {
  type: 'LineString'
  coordinates: Array<[number, number]>
}

export interface RouteResult {
  geometry: RouteGeometry
  distance: number
  duration: number
}

async function get<T>(path: string, timeout?: number): Promise<T> {
  const { data } = await managerApi.get<T>(path, { timeout })
  return data
}

async function post<T>(path: string, payload: unknown): Promise<T> {
  const { data } = await managerApi.post<T>(path, payload)
  return data
}

async function put<T>(path: string, payload: unknown): Promise<T> {
  const { data } = await managerApi.put<T>(path, payload)
  return data
}

async function remove(path: string): Promise<void> {
  await managerApi.delete(path)
}

/** Endpoints de l'administration manager, exposés par microservice-manager. */
export const managerApiRoutes = {
  me: () => get<ManagerProfil>('/me'),
  summary: () => get<DashboardSummary>('/dashboard/summary'),
  salesLast7Days: () => get<DailySales[]>('/ventes/7jours'),
  beverageSplit: () => get<BeverageSplit[]>('/repartition-boissons'),
  profitableDepots: () => get<ProfitableDepot[]>('/points-depot/rentables'),
  // Requête la plus lente de l'API (détail de 200 livraisons) : délai allongé.
  sales: () => get<Sale[]>('/ventes', 45_000),

  clients: () => get<ClientGestion[]>('/clients'),
  agents: () => get<AgentGestion[]>('/agents'),

  produits: () => get<ProduitGestion[]>('/produits'),
  creerProduit: (payload: ProduitPayload) =>
    post<ProduitGestion>('/produits', payload),
  modifierProduit: (id: number, payload: ProduitPayload) =>
    put<ProduitGestion>(`/produits/${id}`, payload),
  supprimerProduit: (id: number) => remove(`/produits/${id}`),

  depots: () => get<DepotGestion[]>('/points-depot'),
  creerDepot: (payload: DepotPayload) =>
    post<DepotGestion>('/points-depot', payload),
  modifierDepot: (id: number, payload: DepotPayload) =>
    put<DepotGestion>(`/points-depot/${id}`, payload),
  supprimerDepot: (id: number) => remove(`/points-depot/${id}`),

  parametres: () => get<ParametresGestion>('/parametres'),
  enregistrerParametres: (payload: ParametresGestion) =>
    put<ParametresGestion>('/parametres', payload),

  geocode: (q: string) =>
    get<GeocodeResult>(`/api/v1/geocode?q=${encodeURIComponent(q)}`),
  reverse: (lat: number, lon: number) =>
    get<ReverseGeocodeResult>(`/api/v1/reverse?lat=${lat}&lon=${lon}`),
  route: (payload: { origin: RoutePoint; destination: RoutePoint }) =>
    post<RouteResult>('/api/v1/route', payload),
}
