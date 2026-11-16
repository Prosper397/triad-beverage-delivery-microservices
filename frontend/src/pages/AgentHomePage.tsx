import { API_URLS } from '../config/env'
import { PlaceholderPage } from '../components/PlaceholderPage'

export function AgentHomePage() {
  return (
    <PlaceholderPage
      role="agent"
      title="Espace agent"
      description="Tournée du jour, livraisons disponibles, prise en charge et saisie des ventes."
      apiUrl={API_URLS.agent}
      upcoming={[
        'Tournée du jour (GET /tournee)',
        'Livraisons disponibles (GET /livraisons/disponibles)',
        'Prise en charge (POST /livraisons/{id}/prendre)',
        'Validation avec GPS (POST /livraisons/{id}/livrer)',
        'Saisie d’une vente multi-lignes (POST /ventes)',
        'Historique des ventes (GET /mes-ventes)',
        'Profil agent',
      ]}
    />
  )
}
