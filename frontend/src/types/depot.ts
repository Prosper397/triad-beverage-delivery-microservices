import type { Coordonnees } from './geo'

export interface Depot extends Coordonnees {
  id: number
  nom: string
  adresse: string | null
}

export type DepotPayload = Omit<Depot, 'id'>

export interface DistancePayload extends Coordonnees {
  point_depot_id: number
}

export interface DistanceResult {
  distance_km: number
  distance_max_km: number
  autorise: boolean
}
