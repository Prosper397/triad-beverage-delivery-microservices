import { agentApi } from './index'

export interface ProduitAgent {
  id: number
  nom: string
  type: string
  prix: number
}

export interface PointDepot {
  id: number
  nom: string
  adresse: string | null
  latitude: number
  longitude: number
}

export interface LigneLivraison {
  produit_id: number
  quantite: number
  prix_unitaire: number
}

export interface Livraison {
  id: number
  statut: string
  client_telephone: string
  point_depot: string | null
  point_depot_id: number | null
  depot_adresse: string | null
  depot_latitude: number | null
  depot_longitude: number | null
  latitude: number | null
  longitude: number | null
  montant_percu: number
  date_heure: string | null
  lignes: LigneLivraison[]
}

export interface ObjectifsAgent {
  date: string
  ventes_jour: number
  chiffre_affaires_jour: number
  livraisons_faites_jour: number
  livraisons_en_cours: number
  objectif_livraisons: number
  pourcentage_objectif: number
}

export interface ProfilAgent {
  id: number
  nom: string
  telephone: string
  role: 'agent'
  deux_fa_actif: boolean
}

export interface SaisieVentePayload {
  client_telephone: string
  point_depot_id?: number | null
  latitude?: number | null
  longitude?: number | null
  montant_percu: number
  lignes: Array<{ produit_id: number; quantite: number }>
}

export interface GeocodeResult {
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

async function get<T>(path: string): Promise<T> {
  const { data } = await agentApi.get<T>(path)
  return data
}

async function post<T>(path: string, payload?: unknown): Promise<T> {
  const { data } = await agentApi.post<T>(path, payload)
  return data
}

/** Endpoints exposés par microservice-agent. */
export const agentApiRoutes = {
  me: () => get<ProfilAgent>('/me'),
  objectifs: () => get<ObjectifsAgent>('/objectifs'),
  tournee: () => get<Livraison[]>('/tournee'),
  disponibles: () => get<Livraison[]>('/livraisons/disponibles'),
  terminees: () => get<Livraison[]>('/livraisons/terminees'),
  prendre: (id: number) => post<Livraison>(`/livraisons/${id}/prendre`),
  livrer: (id: number, latitude: number, longitude: number) =>
    post<Livraison>(`/livraisons/${id}/livrer?latitude=${latitude}&longitude=${longitude}`),
  creerVente: (payload: SaisieVentePayload) => post<Livraison>('/ventes', payload),
  mesVentes: () => get<Livraison[]>('/mes-ventes'),
  produits: () => get<ProduitAgent[]>('/produits'),
  pointsDepot: () => get<PointDepot[]>('/points-depot'),
  geocode: (q: string) =>
    get<GeocodeResult>(`/api/v1/geocode?q=${encodeURIComponent(q)}`),
  route: (payload: { origin: RoutePoint; destination: RoutePoint }) =>
    post<RouteResult>('/api/v1/route', payload),
}
