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
  api/            client HTTP par microservice (axios)
  auth/           contexte JWT, décodage, stockage, garde de routes
  components/     coquille d'espace (en-tête, déconnexion)
  config/         lecture des URLs d'API
  pages/          login, placeholders par rôle, 403, 404
  routes/         table de routage
```

## État actuel

- Squelette uniquement : les pages métier sont des placeholders, aucun écran
  n'appelle encore l'API (pas de produits, pas de dashboard, pas de WebSocket).
- `AuthProvider` restaure un JWT depuis `localStorage`, vérifie `sub`, `role` et
  `exp`, et expose `signIn` / `signOut`.
- `RequireRole` protège `/client`, `/agent` et `/manager` par rôle.
- Les trois clients axios injectent le JWT et déconnectent sur `401` hors
  routes `/auth/`.
- La page de connexion affiche un message explicite : l'appel à
  `/auth/login` puis `/auth/2fa/verify` arrive à l'étape suivante.

## Scripts

```bash
npm run dev      # serveur de développement
npm run build    # vérification TypeScript + build de production
npm run lint     # oxlint
npm run preview  # prévisualisation du build
```
