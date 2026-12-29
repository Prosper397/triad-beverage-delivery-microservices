import type { DistancePayload } from './depot'
import type { LigneCommandePayload } from './produit'

/** Commande vue par le client. */
export interface Commande {
  id: number
  statut: string
  montant_percu: number
  point_depot: string | null
  date_heure: string | null
}

export interface CommandePayload extends DistancePayload {
  lignes: LigneCommandePayload[]
}

export interface CommandeCreee {
  id: number
  statut: string
  montant_total: number
}

export interface LigneLivraison extends LigneCommandePayload {
  prix_unitaire: number
}

/** Livraison ou vente directe vue par l'agent. */
export interface Livraison extends Commande {
  client_telephone: string
  point_depot_id: number | null
  depot_adresse: string | null
  depot_latitude: number | null
  depot_longitude: number | null
  latitude: number | null
  longitude: number | null
  /** Connue seulement pour les livraisons disponibles, si l'agent est localisé. */
  distance_agent_depot_km: number | null
  distance_depot_client_km: number | null
  lignes: LigneLivraison[]
}

export interface ObjectifsAgent {
  date: string
  ventes_jour: number
  chiffre_affaires_jour: number
  livraisons_faites_jour: number
  livraisons_en_cours: number
  max_livraisons_en_cours: number
  objectif_livraisons: number
  pourcentage_objectif: number
}

export interface SaisieVentePayload {
  client_telephone: string
  point_depot_id?: number | null
  latitude?: number | null
  longitude?: number | null
  montant_percu: number
  lignes: LigneCommandePayload[]
}
