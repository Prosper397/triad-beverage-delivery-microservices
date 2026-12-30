# Vérification finale

Date : 3 décembre 2026. Environnement : PostgreSQL local `triad_demo`, trois API FastAPI et frontend Vite. Supabase reste indisponible (voir `docs/DIAGNOSTIC_SUPABASE.md`).

## Tests automatisés

| Contrôle | Résultat |
|---|---|
| `venv/Scripts/python.exe -m pytest -q` | **45 tests passés**, 2 avertissements non bloquants |
| `npm run build` (frontend) | Succès, 513 modules transformés |
| `npm run lint` | Aucun avertissement nouveau ; seul l'avertissement préexistant `react(set-state-in-effect)` subsiste |

## Catalogue client dans le navigateur

Vérification avec Microsoft Edge en mode headless, session client injectée, page `/client` chargée sur `http://127.0.0.1:5173`.

| Image | Dimensions | Chargement | Erreur console |
|---|---|---|---|
| `soda-cola.webp` | 800 × 600 | OK | Aucune |
| `jus-orange.webp` | 800 × 600 | OK | Aucune |
| `soda-citron.webp` | 800 × 600 | OK | Aucune |

Trois cartes produit rendues, trois images chargées, aucune requête en échec. Les textes alternatifs sont présents et décrivent chaque boisson.

## Parcours agent et temps réel

| Étape | Résultat |
|---|---|
| Livraisons disponibles avant | 3 (`#67`, `#68`, `#69`) |
| WebSocket dashboard | Connexion reçue : `connected` |
| Prise en charge de `#67` | `en_cours`, événement `livraison_statut` reçu |
| Tournée après prise | 1 livraison (`#67`) |
| Livraison de `#67` avec GPS `6.1319` / `1.2228` | `livree`, événement `livraison_statut` reçu |
| Vérification en base | `#67` : statut `livree`, `agent_id = 2`, GPS enregistré |
| Livraisons disponibles après | 2 (`#68`, `#69`) |

Le test a consommé une livraison de démonstration ; les deux autres restent disponibles pour tester l'interface agent.

## Services

| Service | Port | État |
|---|---|---|
| Manager | 8000 | `/health` HTTP 200, base OK |
| Client | 8001 | `/health` HTTP 200, base OK |
| Agent | 8002 | `/health` HTTP 200, base OK |
| Frontend Vite | 5173 | HTTP 200 |

Les serveurs sont laissés en fonctionnement.

## Points non vérifiés ou en attente

- **Supabase** : le projet doit être restauré ou recréé depuis le tableau de bord, puis le `DATABASE_URL` mis à jour avec accord. Aucun test n'a été fait sur Supabase après le diagnostic.
- **Qualité visuelle des photos** : les images ont été choisies sur la base des métadonnées Wikimedia (sujet, licence, auteur) et vérifiées techniquement (format, poids, chargement navigateur). Une validation visuelle humaine reste conseillée avant une soutenance.
- **Schéma** : les écarts documentés dans `docs/SCHEMA_COMPARISON.md` n'ont pas été corrigés ; le choix entre aligner les modèles (option A) et garder les migrations comme source de vérité (option B) reste à valider.
- **Colonne `image_url`** : non ajoutée. Le mapping frontend suffit pour les produits actuels. Une colonne en base imposerait une migration et une mise à jour du diagramme de classes.
