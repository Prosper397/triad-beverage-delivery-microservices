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

## Structure

```text
src/
  api/            clients HTTP, endpoints auth, normalisation des erreurs
  auth/           contexte JWT, décodage, stockage, garde de routes, défi 2FA
  components/     coquille d'espace, alertes de formulaire
  config/         lecture des URLs d'API
  pages/          login, 2FA, placeholders par rôle, 403, 404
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
- Les pages métier restent des placeholders : aucune requête métier (produits,
  dashboard, WebSocket) n'est encore effectuée.
- Comptes de démonstration : voir `database/seed.py` (client, agent, manager).

## Scripts

```bash
npm run dev      # serveur de développement
npm run build    # vérification TypeScript + build de production
npm run lint     # oxlint
npm run preview  # prévisualisation du build
```
