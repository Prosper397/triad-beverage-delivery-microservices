import { clientApi } from './index'

export interface Produit {
  id: number
  nom: string
  type: string
  prix: number
  image_url: string | null
}

export interface PointDepot {
  id: number
  nom: string
  adresse: string | null
  latitude: number
  longitude: number
}

export interface Commande {
  id: number
  statut: string
  montant_percu: number
  point_depot: string | null
  date_heure: string | null
}

export interface ProfilClient {
  id: number
  nom: string
  telephone: string
  role: 'client'
  deux_fa_actif: boolean
  visite_3d_debloquee: boolean
}

export interface DistanceResult {
  distance_km: number
  distance_max_km: number
  autorise: boolean
}

export interface CommandeCreee {
  id: number
  statut: string
  montant_total: number
}

export interface VisiteStatut {
  visite_3d_debloquee: boolean
}

export interface VisiteDebloquee {
  visite_3d_debloquee: boolean
  montant_fcfa: number
  message: string
}

export interface DistancePayload {
  point_depot_id: number
  latitude: number
  longitude: number
}

export interface CommandePayload extends DistancePayload {
  lignes: Array<{ produit_id: number; quantite: number }>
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

async function get<T>(path: string): Promise<T> {
  const { data } = await clientApi.get<T>(path)
  return data
}

async function post<T>(path: string, payload?: unknown): Promise<T> {
  const { data } = await clientApi.post<T>(path, payload)
  return data
}

/** Endpoints exposés par microservice-client. */
export const clientApiRoutes = {
  me: () => get<ProfilClient>('/me'),
  produits: () => get<Produit[]>('/produits'),
  pointsDepot: () => get<PointDepot[]>('/points-depot'),
  distanceCheck: (payload: DistancePayload) =>
    post<DistanceResult>('/distance/check', payload),
  creerCommande: (payload: CommandePayload) =>
    post<CommandeCreee>('/commandes', payload),
  mesCommandes: () => get<Commande[]>('/mes-commandes'),
  statutVisite3d: () => get<VisiteStatut>('/visite-3d/statut'),
  debloquerVisite3d: () => post<VisiteDebloquee>('/visite-3d/debloquer'),
  geocode: (q: string) =>
    get<GeocodeResult>(`/api/v1/geocode?q=${encodeURIComponent(q)}`),
  reverse: (lat: number, lon: number) =>
    get<ReverseGeocodeResult>(`/api/v1/reverse?lat=${lat}&lon=${lon}`),
  route: (payload: { origin: RoutePoint; destination: RoutePoint }) =>
    post<RouteResult>('/api/v1/route', payload),
}
