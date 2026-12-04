# Audit des secrets dans l'historique Git

Date : 3 décembre 2026. Les valeurs sensibles ne sont jamais reproduites dans ce document.

## Périmètre

- Toutes les branches et tous les commits (`git log --all -p`).
- Lignes ajoutées uniquement, pour détecter les secrets introduits puis éventuellement supprimés.
- Les deux commits récents `747fe9f` (OpenStreetMap) et `6c6304b` (seed de démonstration) ont aussi été contrôlés séparément.

## Règles recherchées

| Catégorie | Exemple de motif |
|---|---|
| URL PostgreSQL contenant un mot de passe | `postgresql+psycopg2://utilisateur:motdepasse@hote/base` |
| JWT signé | jeton commençant par `eyJ` et contenant trois segments |
| Clé Google | chaîne commençant par `AIza` |
| Jeton personnel Supabase | chaîne commençant par `sbp_` |
| Secret hexadécimal de 64 caractères | sortie typique de `secrets.token_hex(32)` |
| Variables sensibles non vides | `JWT_SECRET`, `INTERNAL_API_SECRET`, `SUPABASE_*_KEY`, `*_PASSWORD`, `API_KEY` |

Les placeholders connus (`VOTRE_*`, `<project-ref>`, `change-me`, `example`, etc.) sont ignorés.

## Résultat

**Aucun secret réel n'a été trouvé dans l'historique.**

Deux alertes techniques ont été examinées puis écartées :

| Commit | Fichier | Alerte | Conclusion |
|---|---|---|---|
| `8c87f1e0` | `.env.example` | `JWT_SECRET` non vide (11 caractères) | Placeholder de type `change-me`, pas un secret |
| `a6729592` | `common/security.py` | mot `JWT_SECRET` détecté | Lecture via `os.getenv(...)`, aucune valeur en dur |

## Fichiers `.env`

- `.env` n'a **jamais** été suivi par Git (aucun commit sur ce chemin).
- `frontend/.env` n'a **jamais** été suivi par Git.
- Les deux fichiers sont ignorés :
  - `.gitignore` ligne 153 : `.env` (s'applique à la racine et aux sous-dossiers) ;
  - `frontend/.gitignore` ligne 27 : `.env`.
- Aucun `.env` n'est présent dans l'index Git actuel.

## Recommandation

Les secrets actuels n'ont pas besoin d'être révoqués sur la seule base de cet audit. Si un `.env` local a déjà été partagé hors du dépôt (message, capture d'écran, archive), il est prudent de régénérer `JWT_SECRET` et `INTERNAL_API_SECRET`, puis de redémarrer les trois API.
