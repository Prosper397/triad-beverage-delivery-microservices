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

| Variable | Microservice | Défaut |
|---|---|---|
| `VITE_API_URL_CLIENT` | client (port 8001) | `http://127.0.0.1:8001` |
| `VITE_API_URL_MANAGER` | manager (port 8000) | `http://127.0.0.1:8000` |
| `VITE_API_URL_AGENT` | agent (port 8002) | `http://127.0.0.1:8002` |

`.env` est ignoré par Git. Seul `.env.example` est versionné.

## Cartes

Les cartes client et agent utilisent **OpenStreetMap** via `leaflet` et ses
tuiles publiques. Aucune clé API, aucun compte et aucune variable
d'environnement ne sont nécessaires. Les itinéraires ouvrent le site public
OpenStreetMap et la visite 360° s'appuie sur l'imagerie de rue libre Mapillary.

## Structure

```text
src/
  api/            clients HTTP, endpoints auth et manager, erreurs normalisées
  auth/           contexte JWT, décodage, stockage, garde de routes, défi 2FA
  components/     coquille d'espace, alertes, états de chargement
  components/dashboard/  cartes KPI, graphiques, tableau et statut WebSocket
  config/         lecture des URLs d'API
  hooks/          chargement des ressources manager, socket temps réel
  utils/          formats FCFA / dates, export CSV, liens OpenStreetMap
  pages/          login, 2FA, dashboard manager, placeholders, 403, 404
  routes/         table de routage
```

## État actuel

- Authentification branchée sur les 3 APIs : le sélecteur d'espace de `/login`
  choisit le microservice (client, agent, gestionnaire).
- Si le backend répond `requires_2fa`, le jeton temporaire est conservé en
  `sessionStorage` et la page `/2fa` appelle `/auth/2fa/verify`.
- Les erreurs API (401, 403, service injoignable) sont affichées dans le
  formulaire.
- `AuthProvider` restaure un JWT depuis `localStorage`, vérifie `sub`, `role` et
  `exp`, et expose `signIn` / `signOut`.
- `RequireRole` protège `/client`, `/agent` et `/manager` par rôle.
- Les trois clients axios injectent le JWT et déconnectent sur `401` hors
  routes `/auth/`.
- Le **dashboard gestionnaire** (`/manager`) consomme `/dashboard/summary`,
  `/ventes/7jours`, `/repartition-boissons`, `/points-depot/rentables` et
  `/ventes` : cartes KPI, histogramme (recharts), donut, meilleur point de
  dépôt, tableau des dernières livraisons et export CSV.
- Chaque bloc gère son squelette de chargement et son erreur avec bouton
  « Réessayer » ; un rafraîchissement manuel recharge les cinq ressources.
- Le dashboard ouvre `/ws/dashboard?token=…` et recharge à chaque trame métier.
  En complément, les 5 ressources sont rafraîchies toutes les 30 s, avec pause
  quand l'onglet est caché et rattrapage au retour au premier plan.
- Tant qu'aucune trame métier n'est reçue, le badge affiche
  « Actualisation auto 30 s » ; il passe à « Temps réel » après la première.
  Le backend n'émet pour l'instant que la trame `connected`.
- Les espaces **client** (`/client`) et **agent** (`/agent`) sont connectés aux
  API : catalogue, panier, vérification de distance, commandes, tournée,
  saisie de vente et objectifs du jour.
- Les cartes client et agent affichent les dépôts et la position GPS dans
  OpenStreetMap, avec liens d'itinéraire.
- Pour tester les parcours GPS en local, utilisez les DevTools du navigateur
  (Sensors/Capteurs → Location) avec `6.1319` / `1.2228`, la position du dépôt
  de démonstration à Lomé.
- Comptes de démonstration : voir `database/seed.py` (client, agent, manager).

## Scripts

```bash
npm run dev      # serveur de développement
npm run build    # vérification TypeScript + build de production
npm run lint     # oxlint
npm run preview  # prévisualisation du build
```
