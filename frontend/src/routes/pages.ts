/**
 * Chargement à la demande des pages : /login ne télécharge ni la carte (Leaflet)
 * ni les graphiques (Recharts). Les liens préchargent la page visée au survol.
 */
export const PAGES = {
  '/client': () => import('@/features/client/pages/ClientHomePage'),
  '/agent': () => import('@/features/agent/pages/AgentHomePage'),
  '/manager': () => import('@/features/manager/pages/ManagerHomePage'),
  '/manager/livraisons': () => import('@/features/manager/pages/LivraisonsPage'),
  '/manager/agents': () => import('@/features/manager/pages/AgentsPage'),
  '/manager/clients': () => import('@/features/manager/pages/ClientsPage'),
  '/manager/produits': () => import('@/features/manager/pages/ProduitsPage'),
  '/manager/depots': () => import('@/features/manager/pages/DepotsPage'),
  '/manager/stocks': () => import('@/features/manager/pages/StocksPage'),
  '/manager/parametres': () => import('@/features/manager/pages/ParametresPage'),
} as const

export const chargerCadreGestionnaire = () => import('@/features/manager/components/ManagerLayout')

export type Chemin = keyof typeof PAGES

/** Un échec est sans conséquence : la page sera redemandée au clic. */
export function precharger(chemin: Chemin): void {
  PAGES[chemin]().catch(() => undefined)
  if (chemin === '/manager') chargerCadreGestionnaire().catch(() => undefined)
}

/** À poser sur un lien : souris, doigt et clavier. */
export function prechargementAuSurvol(chemin: Chemin) {
  const lancer = () => precharger(chemin)
  return { onMouseEnter: lancer, onTouchStart: lancer, onFocus: lancer }
}
