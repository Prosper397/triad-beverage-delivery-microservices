import { API_URLS } from '../config/env'
import { PlaceholderPage } from '../components/PlaceholderPage'

export function ManagerHomePage() {
  return (
    <PlaceholderPage
      role="manager"
      title="Espace gestionnaire"
      description="Tableau de bord, ventes, performance des agents et points de dépôt rentables."
      apiUrl={API_URLS.manager}
      upcoming={[
        'Tableau de bord (GET /dashboard/summary)',
        'Ventes de la semaine (GET /ventes/7jours)',
        'Répartition des boissons (GET /repartition-boissons)',
        'Points de dépôt rentables (GET /points-depot/rentables)',
        'Performance des agents (GET /agents)',
        'Journal des ventes (GET /ventes)',
        'Temps réel via /ws/dashboard (JWT en query)',
        'Écrans Clients / Stocks / Paramètres : routes backend à créer',
      ]}
    />
  )
}
