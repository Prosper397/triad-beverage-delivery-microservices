import { managerApi } from './index'

export interface DashboardSummary {
  chiffre_affaires_jour: number
  livraisons_jour: number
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
  latitude: number | null
  longitude: number | null
}

async function get<T>(path: string): Promise<T> {
  const { data } = await managerApi.get<T>(path)
  return data
}

/** Endpoints du dashboard manager, tels qu'exposés par microservice-manager. */
export const managerApiRoutes = {
  summary: () => get<DashboardSummary>('/dashboard/summary'),
  salesLast7Days: () => get<DailySales[]>('/ventes/7jours'),
  beverageSplit: () => get<BeverageSplit[]>('/repartition-boissons'),
  profitableDepots: () => get<ProfitableDepot[]>('/points-depot/rentables'),
  sales: () => get<Sale[]>('/ventes'),
}
