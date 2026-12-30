# Frontend Triad

Application web mobile-first (React + Vite + Tailwind CSS) pour les espaces
client, agent et gestionnaire.

## Démarrage

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

L'application démarre sur http://127.0.0.1:5173.

## Variables d'environnement

| Variable               | Microservice        | Défaut                  |
| ---------------------- | ------------------- | ----------------------- |
| `VITE_API_URL_CLIENT`  | client (port 8001)  | `http://127.0.0.1:8001` |
| `VITE_API_URL_MANAGER` | manager (port 8000) | `http://127.0.0.1:8000` |
| `VITE_API_URL_AGENT`   | agent (port 8002)   | `http://127.0.0.1:8002` |

`.env` est ignoré par Git. Seul `.env.example` est versionné.

## Cartes

Les cartes client et agent utilisent **OpenStreetMap** via `leaflet` et ses
tuiles publiques. Aucune clé API, aucun compte et aucune variable
d'environnement ne sont nécessaires. Les itinéraires ouvrent le site public
OpenStreetMap.

## Structure

```text
src/
  api/            point d'entrée unique des appels HTTP (`@/api`) : clients, routes
                  par service, erreurs typées (ApiError, NetworkError, ValidationError)
  types/          types partagés par les trois espaces (`@/types`)
  features/       un dossier par métier : pages, composants et hooks qui lui sont propres
    auth/         session JWT, garde de routes, connexion, 2FA
    client/       catalogue, panier, commande
    agent/        tournée, carte, saisie de vente
    manager/      tableau de bord, gestion, export CSV, temps réel
  components/
    ui/           présentation pure, sans logique métier
    layout/       en-tête, aide, choix du thème
    maps/         carte OpenStreetMap et repères
    produits/     visuels et filtres du catalogue
    livraisons/   statut d'une livraison
  hooks/          hooks communs : ressource d'API, envoi, panier, itinéraire
  utils/          fonctions pures : formats, distances, thème
  routes/         table de routage
  tests/          parcours testés : connexion, panier, prise en charge, thème
```

Les dépendances vont dans un seul sens : `features` → `components`, `hooks` →
`api`, `utils`, `types`. Une feature n'importe jamais une autre feature, sauf `auth`.
Les règles métier vivent dans les hooks et les fonctions pures ; les composants
affichent. `@/` désigne `src/`.

## Comportements communs

- **Lectures** : les GET identiques simultanés partagent une requête, sont annulés
  quand l'écran change et réessayés deux fois au plus (panne réseau ou 5xx). Un
  POST n'est jamais relancé.
- **Hors ligne** : une bannière prévient que les données peuvent être anciennes ;
  elles sont rechargées au retour de la connexion.
- **Erreurs** : `ErrorBoundary` isole chaque page et chaque section. L'écran montre
  un message simple et un code court ; le détail reste en console, en
  développement seulement.
- **Chargement** : une page par fichier JavaScript, préchargée au survol des menus.
  Leaflet et Recharts n'arrivent que lorsqu'une carte ou un graphique est affiché.
- **Session** : JWT vérifié au démarrage, déconnexion sur `401`, `RequireRole` par
  espace, seconde étape sur `/2fa` si le compte l'exige.
- **Tableau de bord** : `/ws/dashboard` en temps réel, complété par une
  actualisation toutes les 30 s tant que l'onglet est visible.

Pour tester la position en local : outils du navigateur, Capteurs → Position,
`6.1319` / `1.2228` (dépôt Lomé Centre). Comptes de démonstration : `database/seed.py`.

## Scripts

```bash
npm run dev           # serveur de développement
npm run build         # vérification TypeScript + build de production
npm run typecheck     # vérification TypeScript seule
npm run lint          # oxlint (hooks React, accessibilité, imports)
npm run test          # tests des parcours (Vitest, Testing Library)
npm run format        # mise en forme Prettier
npm run format:check  # contrôle de la mise en forme
npm run preview       # prévisualisation du build
```
