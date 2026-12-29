/** Données propres à l'espace gestionnaire. */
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

export interface Assignation {
  id: number
  statut: string
  agent_id: number
  message: string
  /** L'agent dépasse le nombre conseillé de livraisons en cours. */
  avertissement: string | null
}

export type NiveauStock = 'ok' | 'bas' | 'rupture'

export interface StockGestion {
  point_depot_id: number
  point_depot: string
  produit_id: number
  produit: string
  type: string
  image_url: string | null
  quantite: number
  seuil_alerte: number
  niveau: NiveauStock
}

/** Un champ absent garde sa valeur. */
export interface StockPayload {
  quantite?: number
  seuil_alerte?: number
}

export interface Annulation {
  id: number
  statut: string
  message: string
}

export interface ParametresGestion {
  /** Rayon autour du client pour confirmer une livraison. */
  distance_max_km: number
  /** Rayon autour du dépôt où un client peut commander. */
  zone_livraison_km: number
  objectif_livraisons_jour: number
  max_livraisons_en_cours: number
}
