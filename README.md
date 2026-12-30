<h1>
  <img src="docs/icons/cup-soda.svg" height="34" align="top">
  Triad-Beverage-Delivery
</h1>

Plateforme de livraison de boissons en architecture microservices, réalisée pour le cours de Programmation Distribuée (SAÉ), à partir du cahier des charges de l'entreprise ESSIVIVI-Sarl.

<p>
  <img src="docs/icons/python.svg" alt="Python" title="Python" height="30">&nbsp;
  <img src="docs/icons/fastapi.svg" alt="FastAPI" title="FastAPI" height="30">&nbsp;
  <img src="docs/icons/postgresql.svg" alt="PostgreSQL" title="PostgreSQL" height="30">&nbsp;
  <img src="docs/icons/supabase.svg" alt="Supabase" title="Supabase" height="30">&nbsp;
  <img src="docs/icons/sqlalchemy.svg" alt="SQLAlchemy" title="SQLAlchemy" height="30">&nbsp;
  <img src="docs/icons/html5.svg" alt="HTML5" title="HTML5" height="30">&nbsp;
  <img src="docs/icons/tailwindcss.svg" alt="Tailwind CSS" title="Tailwind CSS" height="30">&nbsp;
  <img src="docs/icons/javascript.svg" alt="JavaScript" title="JavaScript" height="30">&nbsp;
  <img src="docs/icons/git.svg" alt="Git" title="Git" height="30">
</p>

La maquette, les trois microservices FastAPI et les trois interfaces React sont connectés : les événements métier diffusent les mises à jour au dashboard en temps réel.

## <img src="docs/icons/target.svg" height="24" align="top"> Le besoin

ESSIVIVI-Sarl livre des boissons à des bars et des restaurants. Le cahier des charges demande trois choses : que les agents commerciaux enregistrent leurs ventes sur le terrain, avec la position GPS du point de dépôt ; que les clients puissent commander depuis leur téléphone ; et que le gérant ait une vue d'ensemble de l'activité (ventes, performance des agents, points de dépôt les plus rentables).

## <img src="docs/icons/smartphone.svg" height="24" align="top"> Les trois interfaces

| | Interface | Utilisateur | Ce qu'elle permet |
|---|---|---|---|
| <img src="docs/icons/shopping-bag.svg" height="22"> | Client | Le client final | Parcourir le catalogue, voir le stock du point de dépôt, remplir un panier, commander dans la zone de livraison, annuler une commande en attente |
| <img src="docs/icons/truck.svg" height="22"> | Agent | Le commercial | Voir sa tournée, saisir une vente, capturer la position GPS du point de dépôt |
| <img src="docs/icons/layout-dashboard.svg" height="22"> | Gestionnaire | Le responsable | Suivre le chiffre d'affaires, les livraisons, les agents, les stocks de chaque dépôt, le point de dépôt le plus rentable |

## <img src="docs/icons/network.svg" height="24" align="top"> Architecture

```text
                   Base PostgreSQL (Supabase)
                              |
          +-------------------+-------------------+
          |                   |                   |
  microservice-client  microservice-manager  microservice-agent
     FastAPI :8001        FastAPI :8000        FastAPI :8002
          ^                   ^                   ^
          | HTTP/JSON         | HTTP/JSON         | HTTP/JSON
          |                   | + WebSocket       |
    Interface client   Dashboard gestionnaire  Interface agent
```

Flux inter-services : le client et l'agent publient des événements sur `/internal/events` du manager via un HTTP signé en HMAC (`INTERNAL_API_SECRET`) ; le manager les retransmet ensuite aux navigateurs sur `/ws/dashboard`.

Chaque service a ses propres routes et son propre port. Les trois partagent une même base de données et un paquet commun (`common/`) qui contient les modèles : c'est un choix de simplicité, pas une séparation stricte des données.

## <img src="docs/icons/wrench.svg" height="24" align="top"> Choix techniques

| Sujet | Choix | Pourquoi |
|---|---|---|
| Backend | FastAPI | Imposé par le sujet, documentation Swagger générée automatiquement |
| Base de données | PostgreSQL hébergée sur Supabase | Nos données sont relationnelles et le dashboard repose sur des agrégations (SUM, GROUP BY) |
| Accès aux données | SQLAlchemy | Les modèles sont écrits une fois et partagés entre les services |
| Authentification | JWT et 2FA par code à 6 chiffres (TOTP, via pyotp) | Compatible avec les applications d'authentification, sans dépendre d'un service SMS payant |
| Vérification de distance | Formule de Haversine côté serveur, cartes OpenStreetMap (Leaflet) | Le calcul reste fiable et testable ; les cartes sont libres, sans clé API ni facturation |
| Communication inter-services | HTTP interne signé en HMAC avec horodatage | Les événements du client et de l'agent atteignent le manager sans dépendre d'un courtier de messages |
| Administration gestionnaire | CRUD produits et points de dépôt, paramètres métier stockés en base | Le gestionnaire pilote le catalogue, les dépôts et les règles (zone de livraison, distance de confirmation, plafond par agent, objectif) sans redéploiement |
| Images produits | Photos libres stockées en local, mapping JSON et visuel par défaut | Pas de hotlinking, licences tracées dans `docs/CREDITS.md`, fallback pour les produits sans photo |
| Temps réel | WebSocket | Les nouvelles ventes apparaissent sur le dashboard sans recharger la page |
| Interfaces | React + Vite + Tailwind, servies par Nginx | Trois espaces connectés aux API, avec géolocalisation du navigateur |

## <img src="docs/icons/panels-top-left.svg" height="24" align="top"> La maquette

Le fichier `index.html` est un prototype interactif sans backend : trois boutons en haut de page permettent de passer d'une interface à l'autre. Les données sont fictives.

- **Client** : catalogue (Coca-Cola, Sprite, jus d'orange, bière locale), panier avec total, message de zone de livraison (validation bloquée à plus de 10 km du dépôt), connexion 2FA dans une fenêtre dédiée (code de démonstration : `123456`).
- **Gestionnaire** : menu latéral complet (tableau de bord, livraisons, agents, clients, produits, paramètres), chiffre d'affaires, graphique des ventes sur 7 jours, répartition des boissons, point de dépôt le plus rentable, tableau des dernières transactions (agent, téléphone, adresse, GPS, quantité, montant, heure). L'administration permet de filtrer les livraisons, rechercher un client, gérer le catalogue et les points de dépôt, et modifier les paramètres métier.
- **Agent** : ventes et livraisons du jour, objectif quotidien, liste des livraisons à faire, et un bouton « + » qui ouvre le formulaire de saisie d'une vente avec capture de la position GPS (géolocalisation du navigateur, position simulée en secours).

Charte : vert profond `#145c45`, orange `#f28c28`, fond crème `#f7f5ef`, polices Inter et Poppins, Tailwind CSS et Font Awesome chargés par CDN.

## <img src="docs/icons/network.svg" height="24" align="top"> Diagrammes UML

Les cinq diagrammes du projet sont disponibles dans `docs/uml/`, avec le PDF complet, les exports PNG et SVG, et les sources PlantUML dans `docs/uml/src/`. Ils couvrent la zone de livraison autour du dépôt et la confirmation près du client, le tableau de bord (KPI, graphiques, meilleur dépôt), l'export CSV, les événements WebSocket et OpenStreetMap.

| Diagramme | Contenu | Aperçu | Source |
|---|---|---|---|
| Cas d'utilisation | Acteurs principaux et secondaires (OpenStreetMap, TOTP, géolocalisation) | [PNG](docs/uml/01_cas_utilisation.png) · [SVG](docs/uml/01_cas_utilisation.svg) | [PlantUML](docs/uml/src/01_cas_utilisation.puml) |
| Séquence — commande client | Zone de livraison (10 km), vérification du stock, création, prise en charge, événements WebSocket | [PNG](docs/uml/02_sequence_commande.png) · [SVG](docs/uml/02_sequence_commande.svg) | [PlantUML](docs/uml/src/02_sequence_commande.puml) |
| Séquence — livraison agent | GPS, contrôle de distance au client (1 km), diffusion de l'événement au dashboard manager | [PNG](docs/uml/03_sequence_livraison.png) · [SVG](docs/uml/03_sequence_livraison.svg) | [PlantUML](docs/uml/src/03_sequence_livraison.puml) |
| Activités | Cycle de vie d'une commande, refus hors rayon, notifications temps réel | [PNG](docs/uml/04_activites.png) · [SVG](docs/uml/04_activites.svg) | [PlantUML](docs/uml/src/04_activites.puml) |
| Classes | Modèle métier, dont `StockDepot` et `Produit.imageUrl` | [PNG](docs/uml/05_classes.png) · [SVG](docs/uml/05_classes.svg) | [PlantUML](docs/uml/src/05_classes.puml) |

Le document complet est aussi disponible en [PDF](docs/uml/UML_Triad-Beverage-Delivery.pdf).

## <img src="docs/icons/folder-tree.svg" height="24" align="top"> Structure du dépôt

```text
triad-beverage-delivery-microservices/
  index.html               maquette interactive
  database/
    schema.sql             schéma de la base (à exécuter dans Supabase)
    sql/                   migration du stock et stock initial, pour le SQL Editor
  common/
    database.py            connexion à la base
    models.py              modèles SQLAlchemy partagés
    stock.py               réservation, réapprovisionnement et annulation
    internal.py            signature HMAC du canal interne
    internal_client.py     publication des événements vers le manager
  microservice-client/     API de l'interface client (+ Dockerfile)
  microservice-manager/    API du dashboard (+ Dockerfile)
  microservice-agent/      API de l'interface agent (+ Dockerfile)
  frontend/                interfaces React (+ Dockerfile, nginx.conf)
  tests/                   suite pytest (API, événements, objectifs, dashboard)
  docs/icons/              icônes utilisées dans ce README
  docs/uml/                diagrammes UML (PDF, PNG, SVG)
  docs/uml/src/            sources PlantUML
  docs/CREDITS.md          crédits et licences des images produits
  frontend/public/images/produits/  photos locales des boissons
  .env.example             modèle de configuration
  docker-compose.yml       orchestration des quatre conteneurs
  requirements.txt
```

## <img src="docs/icons/terminal.svg" height="24" align="top"> Lancer le projet

### Prérequis

- Python 3.12 et Node.js 22 pour le développement sans Docker ;
- Docker et Docker Compose pour le lancement conteneurisé ;
- un projet Supabase : la base de données reste externe, il n'y a pas de PostgreSQL dans le Compose.

### 1. Préparer la base et les secrets

```bash
git clone https://github.com/Prosper397/triad-beverage-delivery-microservices.git
cd triad-beverage-delivery-microservices
```

1. Créer un projet Supabase, puis exécuter `database/schema.sql` dans le SQL Editor.
2. Copier `.env.example` en `.env` et renseigner `DATABASE_URL` avec la chaîne de connexion (préfixe `postgresql+psycopg2://` obligatoire).
3. Générer deux secrets distincts avec `python -c "import secrets; print(secrets.token_hex(32))"`, puis les reporter dans `JWT_SECRET` et `INTERNAL_API_SECRET`. Ces valeurs doivent être **identiques dans les trois API**.
4. Facultatif : charger des données de démonstration avec `PYTHONPATH=. python database/seed.py`, puis `PYTHONPATH=. python database/seed_demo.py` pour le dashboard. Ces scripts refusent de tourner si `ENV=production`.

Le fichier `.env` contient des secrets : il ne doit jamais être commité.

Les cartes ne demandent aucune configuration : elles reposent sur OpenStreetMap et ses tuiles libres, sans clé API ni compte. La recherche d'adresse (géocodage / géocodage inverse) passe par Nominatim et le calcul d'itinéraire par OSRM, exposés par le backend sur `GET /api/v1/geocode?q=...`, `GET /api/v1/reverse?lat=...&lon=...` et `POST /api/v1/route` (cache mémoire 1 h, limitation Nominatim 1 req/s). Les itinéraires peuvent aussi s'ouvrir sur le site OpenStreetMap.

### 2. Lancer avec Docker Compose (recommandé)

```bash
docker compose up --build
```

| Accès | URL |
|---|---|
| Interfaces React | http://localhost:8080 |
| Documentation API manager | http://localhost:8000/docs |
| Documentation API client | http://localhost:8001/docs |
| Documentation API agent | http://localhost:8002/docs |

Compose force `MANAGER_URL=http://manager:8000` dans les conteneurs, quelle que soit la valeur du `.env` : `127.0.0.1` désignerait le conteneur lui-même. Les URL des API sont injectées dans le bundle React au build via les arguments `VITE_API_URL_*` : ce sont des URL vues par le navigateur (`localhost`), pas des noms de services Docker. Les cartes OpenStreetMap ne demandent aucun secret au build.

Pour arrêter : `docker compose down`.

### 3. Développer sans Docker

Les API chargent automatiquement le `.env` de la racine (`load_dotenv()` dans `common/database.py`) : lancez chaque commande depuis la racine du dépôt, dans un terminal distinct.

Installez une fois les dépendances Python : `pip install -r requirements.txt`.

| Service | Port | Commande (une par terminal, depuis la racine) |
|---|---|---|
| Manager | 8000 | `PYTHONPATH=. uvicorn main:app --app-dir microservice-manager --port 8000 --reload` |
| Client | 8001 | `PYTHONPATH=. uvicorn main:app --app-dir microservice-client --port 8001 --reload` |
| Agent | 8002 | `PYTHONPATH=. uvicorn main:app --app-dir microservice-agent --port 8002 --reload` |
| Frontend | 5173 | `cd frontend && npm ci && cp -n .env.example .env && npm run dev` |

L'interface est alors disponible sur http://localhost:5173. La maquette statique reste consultable en ouvrant directement `index.html`. Les cartes OpenStreetMap fonctionnent sans configuration supplémentaire.

#### Comptes de démonstration

Créés par `database/seed.py`, ces comptes servent uniquement au développement local. Ne les réutilisez pas en production.

| Espace | Téléphone | Mot de passe |
|---|---|---|
| Client | `90000001` | `client123` |
| Agent | `90000002` | `agent123` |
| Gestionnaire | `90000003` | `manager123` |

#### Base PostgreSQL locale (si Supabase est indisponible)

Le profil local est celui activé par défaut dans `.env.example`. Un PostgreSQL local permet de tester sans dépendre de Supabase. Avec l'authentification `trust` sur `127.0.0.1`, aucun mot de passe n'est requis :

```bash
# 1. Créer la base (adapter le chemin de psql si besoin)
"/c/Program Files/PostgreSQL/18/bin/psql" -h 127.0.0.1 -U postgres -c "CREATE DATABASE triad_demo"

# 2. Dans .env, utiliser le profil local
#    DATABASE_URL=postgresql+psycopg2://postgres@127.0.0.1:5432/triad_demo

# 3. Appliquer le schéma et charger les données de démonstration
PYTHONPATH=. python -m alembic upgrade head
PYTHONPATH=. python database/seed.py
PYTHONPATH=. python database/seed_demo.py
```

`seed_demo.py` ajoute 20 livraisons terminées pour le dashboard et 3 livraisons en attente, visibles dans l'espace agent. Ces 3 livraisons réservent leur stock dans le dépôt de Lomé Centre ; `--reset` supprime les livraisons de démo et rend ce stock.

#### Revenir sur Supabase

1. Vérifier que le projet existe et n'est pas en pause (voir [`docs/DIAGNOSTIC_SUPABASE.md`](docs/DIAGNOSTIC_SUPABASE.md)).
2. Dans `.env`, remplacer `DATABASE_URL` par la chaîne **Session pooler** du projet, en gardant le préfixe `postgresql+psycopg2://` et l'utilisateur `postgres.<project-ref>`. Le profil 2 de `.env.example` sert de modèle.
3. Appliquer le schéma, au choix :
   - recommandé : `PYTHONPATH=. python -m alembic upgrade head` ;
   - ou exécuter `database/schema.sql` dans le SQL Editor Supabase, puis `PYTHONPATH=. python -m alembic stamp head` pour marquer les migrations comme déjà appliquées. Sur une base **neuve** seulement : ce fichier ne modifie pas les tables existantes.
4. Recharger éventuellement les données de démonstration avec `database/seed.py` et `database/seed_demo.py`.
5. Redémarrer les trois API, puis vérifier `GET /health/db` sur les ports 8000, 8001 et 8002.

#### Tester les parcours GPS

Deux règles de distance, modifiables par le gestionnaire dans « Paramètres » :

- **Client** : il doit se trouver dans la zone de livraison du dépôt (`zone_livraison_km`, 10 km par défaut). Sa position est obligatoire et devient l'adresse de livraison.
- **Agent** : il confirme la livraison à 1 km au plus du client (`distance_max_km`), ou du dépôt si la commande n'a pas de position.

L'agent choisit ses livraisons, triées du dépôt le plus proche au plus lointain s'il partage sa position. Il ne peut pas en avoir plus de 3 en cours (`max_livraisons_en_cours`), et une commande ne peut être prise que par un seul agent. Le gestionnaire peut aussi assigner une livraison en attente depuis la page Livraisons ; il est averti si l'agent dépasse ce maximum, sans être bloqué.

En local, ouvrez les DevTools du navigateur → **Sensors / Capteurs** → **Location**, puis utilisez `6.1319` / `1.2228` (latitude / longitude du dépôt de démo).

#### Stock par point de dépôt

Chaque dépôt a son propre stock pour chaque boisson (table `stock_depot`). Un produit jamais approvisionné dans un dépôt y est en rupture.

| Action | Effet sur le stock |
|---|---|
| Commande d'un client | Retirée du dépôt choisi ; refusée (409) si le stock ne suffit pas, avec les produits manquants |
| Vente directe d'un agent | Retirée du dépôt choisi (409 si insuffisant) ; sans dépôt, le stock ne bouge pas |
| Annulation par le client (commande en attente) | Remise dans le dépôt |
| Annulation par le gestionnaire (livraison en cours) | Remise dans le dépôt |
| Réapprovisionnement ou correction | Page « Stocks » du gestionnaire |

La vérification et le retrait se font dans la même transaction, lignes de stock verrouillées : deux clients ne peuvent pas acheter la même dernière bouteille. Les livraisons annulées ne comptent pas dans les statistiques. Le stock transporté par les agents n'est pas suivi.

| Route | Service | Rôle |
|---|---|---|
| `GET /points-depot/{id}/stocks` | client, agent | public côté client, agent connecté côté agent |
| `POST /commandes/{id}/annuler` | client | client propriétaire de la commande |
| `GET /stocks` | gestionnaire | gestionnaire |
| `PUT /stocks/{depot}/{produit}` | gestionnaire | gestionnaire (quantité comptée, seuil d'alerte) |
| `POST /stocks/{depot}/{produit}/reapprovisionner` | gestionnaire | gestionnaire |
| `POST /livraisons/{id}/annuler` | gestionnaire | gestionnaire |

Sur une base existante : appliquer la migration (`alembic upgrade head`, ou `database/sql/a4d9c2b71e60_stock_depot.sql` dans le SQL Editor), exécuter `database/sql/stock_initial.sql` (20 à 50 unités par produit), puis redémarrer les trois API. Sans stock initial, toutes les boissons apparaissent en rupture. En local, `seed.py` crée ce stock sans toucher aux quantités existantes.

### 4. Tests et contrôles

Depuis la racine du dépôt :

```bash
python -m pytest -q
python -m compileall -q common microservice-agent microservice-client microservice-manager tests
```

Pour le frontend :

```bash
cd frontend
npm run lint
npm run format:check
npm run test
GOMAXPROCS=1 npm run build
```

La suite pytest utilise une base SQLite isolée : elle n'a donc pas besoin de Supabase ni du `.env`. SQLite ignore les verrous de ligne : les commandes simultanées ont été vérifiées à part, sur PostgreSQL.

### 5. Limites connues

- Aucun linter Python n'est installé dans l'environnement (`ruff` absent) : `compileall` sert de contrôle syntaxique.
- Le compilateur TypeScript 7 est natif (Go) : sous Windows, sans `GOMAXPROCS=1`, le build peut échouer avec `VirtualAlloc ... failed with errno=1455` / `out of memory`. `GOMAXPROCS=1` est déjà positionné dans le Dockerfile du frontend.
- Les cartes utilisent les tuiles publiques d'OpenStreetMap via Leaflet : aucune clé n'est nécessaire, mais le serveur de tuiles communautaire est prévu pour un usage modéré. Pour une charge de production, pointez `TUILE_OSM` vers un fournisseur de tuiles (MapTiler, Thunderforest, serveur auto-hébergé) et conservez l'attribution. Les itinéraires passent par le site public OpenStreetMap (moteur OSRM), gratuit.
- `DATABASE_URL` doit être joignable depuis les conteneurs : utilisez l'hôte public Supabase (`db.xxxxxxxx.supabase.co`), jamais `localhost`.

## <img src="docs/icons/users.svg" height="24" align="top"> Équipe

| Membre | GitHub |
|---|---|
| Prosper | [Prosper397](https://github.com/Prosper397) |
| Peace | [TCHAZINON](https://github.com/TCHAZINON) |
| Joanna | [Jo-dev-pop](https://github.com/Jo-dev-pop) |

## <img src="docs/icons/git-branch.svg" height="24" align="top"> Organisation du travail

La branche `main` reste stable. Chaque fonctionnalité se développe sur sa propre branche (`feature-...`) et passe par une Pull Request relue par un autre membre de l'équipe avant d'être fusionnée.

## <img src="docs/icons/list-checks.svg" height="24" align="top"> Avancement

- [x] Analyse du cahier des charges
- [x] Maquette interactive
- [x] Structure des trois microservices
- [x] Schéma de la base de données
- [x] Routes du gestionnaire (ventes, agents, points de dépôt rentables)
- [x] Routes de l'agent (saisie de vente avec GPS)
- [x] Routes du client (catalogue, panier, vérification de distance)
- [x] Authentification et 2FA (JWT, TOTP/pyotp)
- [x] Intégration d'OpenStreetMap (cartes client et agent via Leaflet, sans clé API)
- [x] Dashboard en temps réel (WebSocket, endpoint `/ws/dashboard` côté gestionnaire)
- [x] Connexion des interfaces React aux API
- [x] Administration gestionnaire (livraisons, agents, clients, produits, paramètres, dépôts)
- [x] Stock par point de dépôt (contrôle à la commande, réapprovisionnement, annulation)
- [x] Tests automatisés (pytest, base SQLite isolée)
- [x] Dockerisation et documentation (Docker Compose, Nginx)

Projet réalisé dans le cadre de la SAÉ Programmation Distribuée, année 2026-2027.

---

Icônes : [Lucide](https://lucide.dev) (licence ISC) et [Simple Icons](https://simpleicons.org) (CC0).
