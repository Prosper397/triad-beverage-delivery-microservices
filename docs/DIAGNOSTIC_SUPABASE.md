# Diagnostic de la connexion Supabase

Date : 3 décembre 2026. Aucune valeur sensible (mot de passe, secret, project-ref complet) n'est reproduite dans ce document.

## Ce qui a été testé

Le `DATABASE_URL` du `.env` a été lu sans être modifié, puis analysé et utilisé pour une tentative de connexion.

| Élément | Constat |
|---|---|
| Schéma SQLAlchemy | `postgresql+psycopg2` (correct pour le pilote du projet) |
| Hôte | pooler Supabase (`aws-1-eu-west-1.pooler.supabase.com`) |
| Port | `5432` (Session pooler) |
| Base | `postgres` |
| Utilisateur | format `postgres.<project-ref>` (correct) |
| Project-ref | présent, 20 caractères |
| Mot de passe | présent dans l'URL |
| Paramètres d'URL | aucun (`sslmode` non forcé) |

## Résultats

| Test | Résultat |
|---|---|
| Résolution DNS du pooler configuré | OK |
| Résolution DNS du pooler voisin `aws-0-…` | OK |
| Connexion au pooler configuré | **ÉCHEC** : `FATAL: (ENOTFOUND) tenant/user … not found` |
| Résolution DNS de la connexion directe `db.<ref>.supabase.co` | **ÉCHEC** (nom introuvable) |
| Endpoint public `https://<ref>.supabase.co/auth/v1/health` | **ÉCHEC** (injoignable) |

Le test de connexion directe a été interrompu par un bug du script de diagnostic (`not enough values to unpack`), pas par une réponse de Supabase. Les autres indices suffisent à conclure.

## Cause probable

Le project-ref configuré ne correspond plus à un projet Supabase actif sur ce pooler. Trois scénarios, par ordre de probabilité :

1. **Projet supprimé ou jamais créé** : ni l'hôte direct ni l'endpoint public ne répondent. C'est le scénario le plus cohérent avec les échecs DNS.
2. **Projet en pause** : un projet Supabase gratuit mis en pause n'expose plus sa base ; le pooler peut alors répondre `tenant/user not found`.
3. **Mauvais hôte de pooler** : un projet existant dans une autre région ne sera pas trouvé sur `aws-1-eu-west-1`. Le format `postgres.<project-ref>` est en revanche correct, et le mot de passe est bien présent.

Le problème n'est donc pas un simple mot de passe erroné ni un mauvais format d'utilisateur.

## Correction à faire dans le tableau de bord Supabase

1. Se connecter à <https://supabase.com/dashboard> et vérifier que le projet apparaît toujours.
2. S'il est **en pause**, le restaurer et attendre la fin du redémarrage.
3. S'il a été **supprimé**, créer un nouveau projet, puis exécuter `database/schema.sql` (ou les migrations Alembic) et recharger les données de démonstration.
4. S'il existe et est actif : **Project Settings → Database → Connection string**, choisir la méthode **Session pooler**, puis copier la chaîne exacte. Vérifier que :
   - l'utilisateur est bien `postgres.<project-ref>` ;
   - l'hôte de pooler correspond à la région affichée (`aws-0-…` ou `aws-1-…`) ;
   - le port est `5432` pour le Session pooler (ou `6543` pour le Transaction pooler) ;
   - le mot de passe est celui du projet, avec les caractères spéciaux encodés dans l'URL.
5. Mettre à jour `DATABASE_URL` dans le `.env` **uniquement après accord**, en conservant le préfixe `postgresql+psycopg2://`.

## État actuel

Le `.env` n'a pas été modifié pendant cette étape. Les services continuent de tourner sur la base PostgreSQL locale `triad_demo`, ce qui permet de tester l'application sans dépendre de Supabase.

## Mise à jour du 4 décembre 2026 : connexion rétablie

La connexion avec le `DATABASE_URL` du `.env` répond désormais (`select 1` OK). Le projet Supabase a donc été restauré ou recréé entre-temps.

État constaté avant migration :

- tables présentes : `utilisateur`, `point_depot`, `produit`, `livraison`, `ligne_livraison`, `alembic_version` ;
- version Alembic : `5d87f45c46b6` (baseline) ;
- données : 3 utilisateurs, 1 dépôt, 3 produits, 1 livraison, 2 lignes.

Un profil local `.env.supabase` (ignoré par Git, jamais affiché) a été créé à partir des variables du `.env`. `alembic upgrade head` y a appliqué :

- `7c1d2e3f4a5b` : table `parametre` ;
- `c63b90335318` : colonne `produit.image_url`.

Vérifications après migration :

- version Alembic : `c63b90335318` ;
- table `parametre` présente ;
- colonne `produit.image_url` présente ;
- `image_url` renseigné pour les 3 produits de démo ;
- aucune donnée supprimée (mêmes compteurs).

Le `.env` n'a toujours pas été modifié et les services locaux continuent d'utiliser `triad_demo`.

