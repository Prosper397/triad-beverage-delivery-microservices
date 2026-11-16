import { API_URLS } from '../config/env'
import { PlaceholderPage } from '../components/PlaceholderPage'

export function ClientHomePage() {
  return (
    <PlaceholderPage
      role="client"
      title="Espace client"
      description="Catalogue, panier, point de dépôt, vérification de distance et suivi des commandes."
      apiUrl={API_URLS.client}
      upcoming={[
        'Catalogue connecté à GET /produits',
        'Choix du point de dépôt (GET /points-depot)',
        'Géolocalisation et POST /distance/check',
        'Création de commande (POST /commandes)',
        'Historique et détail (GET /mes-commandes)',
        'Visite 360° (POST /visite-3d/debloquer, GET /visite-3d/statut)',
        'Profil client et préférences',
      ]}
    />
  )
}
