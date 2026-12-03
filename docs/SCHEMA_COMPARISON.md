# Comparaison des modèles, migrations et `schema.sql`

Date : 3 décembre 2026. Cette comparaison est **informative** : aucun fichier de schéma, modèle ou migration n'a été corrigé.

## Méthode

- Lecture de `common/models.py`.
- Lecture des deux migrations Alembic (`5d87f45c46b6` baseline, `7c1d2e3f4a5b` paramètres).
- Lecture de `database/schema.sql`.
- Comparaison automatique entre `Base.metadata` et la base PostgreSQL locale issue des migrations (`alembic.autogenerate.compare_metadata`), complétée par une vérification manuelle des contraintes CHECK, qu'Alembic ne compare pas par défaut.

## Synthèse

| Élément | Modèles SQLAlchemy | Migrations Alembic | `schema.sql` | Écart constaté |
|---|---|---|---|---|
| Tables | 6 tables | 6 tables | 6 tables | Aucun |
| Types texte | `String` (VARCHAR) | `Text` (TEXT) | `text` (TEXT) | **Type différent** entre modèles et base réelle, sans impact fonctionnel |
| Clés primaires | `BigInteger` sans `Identity` | `Identity(always=True)` | `generated always as identity` | **Écart** : un `create_all()` produirait des `BIGSERIAL`, pas des colonnes IDENTITY |
| `utilisateur.telephone` | `unique=True` | `UniqueConstraint` | `unique` | Équivalent |
| `utilisateur.role` | CHECK `ck_role` | CHECK `ck_role` | CHECK inline | Équivalent, nommage différent |
| `utilisateur.deux_fa_actif` | défaut Python `False` | `server_default=false` | `default false` | **Écart** : pas de défaut côté base dans le modèle |
| `utilisateur.visite_3d_debloquee` | défaut Python `False` | `server_default=false` | `default false` | **Écart** : idem |
| `utilisateur.cree_le` | `server_default=now()` | `server_default=now()` | `default now()` | Équivalent |
| `produit.prix` | `Numeric(12,2)` | `Numeric(12,2)` + CHECK `ck_produit_prix` | `numeric(12,2)` + CHECK | **Écart** : contrainte `prix >= 0` absente du modèle |
| `livraison.statut` | défaut Python + CHECK `ck_statut` | `server_default='en_attente'` + CHECK `ck_statut` | `default 'en_attente'` + CHECK | **Écart** : pas de défaut côté base dans le modèle |
| Statuts autorisés | `en_attente`, `en_cours`, `livree` | idem | idem | Aucun |
| `livraison.montant_percu` | défaut Python `0` | `server_default=0` + CHECK `ck_livraison_montant` | `default 0` + CHECK | **Écart** : défaut base et contrainte `>= 0` absents du modèle |
| `livraison.date_heure` | `server_default=now()` | `server_default=now()` | `default now()` | Équivalent |
| `ligne_livraison.quantite` | `Integer` | `Integer` + CHECK `ck_ligne_quantite` | `integer` + CHECK | **Écart** : contrainte `> 0` absente du modèle |
| `ligne_livraison.prix_unitaire` | `Numeric(12,2)` | `Numeric(12,2)` + CHECK `ck_ligne_prix` | `numeric(12,2)` + CHECK | **Écart** : contrainte `>= 0` absente du modèle |
| `ligne_livraison.livraison_id` | FK `ON DELETE CASCADE` | FK `ON DELETE CASCADE` | FK `ON DELETE CASCADE` | Aucun |
| Index `livraison` | absents | 4 index (`agent`, `client`, `depot`, `statut`) | 4 index identiques | **Écart** : index absents des modèles |
| `parametre` | 2 colonnes, clé primaire `cle` | créée par la 2e migration | présente | Aucun |
| Nullabilité | conforme (`Mapped[...]` / `Optional`) | conforme | conforme | Aucun |
| Types flottants | `Float` | `Float` | `double precision` | Équivalent en PostgreSQL |
| Nommage des CHECK | nommés pour `ck_role` et `ck_statut` seulement | tous nommés | inline, donc générés par PostgreSQL | **Écart de nommage** uniquement |
| Idempotence | non applicable | migrations à usage unique | `create table if not exists` | Différence d'exploitation, pas de schéma |

## Différences qui comptent réellement

1. **Contraintes CHECK manquantes dans les modèles** : `prix >= 0`, `montant_percu >= 0`, `quantite > 0`, `prix_unitaire >= 0`. La base les applique, mais le modèle seul ne les décrit pas.
2. **Index manquants dans les modèles** : les quatre index de `livraison` existent dans la base et dans `schema.sql`, pas dans `Base.metadata`.
3. **Défauts serveur manquants dans les modèles** : `deux_fa_actif`, `visite_3d_debloquee`, `statut`, `montant_percu` reposent sur Python dans les modèles. Une insertion SQL directe n'aurait pas les mêmes valeurs par défaut.
4. **Identité des clés primaires** : les migrations et `schema.sql` utilisent `GENERATED ALWAYS AS IDENTITY` ; les modèles ne le déclarent pas. C'est sans effet tant que les migrations restent la source de vérité du schéma, mais un `create_all()` divergerait.
5. **Types texte** : `VARCHAR` côté modèles, `TEXT` côté base. PostgreSQL les traite de façon très proche, mais l'autogenerate Alembic les signale comme différences de type.

## Point d'attention

`schema.sql` et les migrations décrivent le même schéma, mais `schema.sql` n'est pas exécuté par Alembic : il sert de référence pour le SQL Editor Supabase. Toute correction future devra être répercutée aux deux endroits, ou bien l'un des deux devra être désigné comme source unique de vérité.

## Décision attendue

Aucune correction n'a été appliquée. Deux options possibles, à valider :

- **Option A** : aligner les modèles sur la base (ajouter les CHECK, les index et les `server_default`) pour que `Base.metadata` décrive fidèlement le schéma.
- **Option B** : conserver les migrations comme seule source de vérité et documenter explicitement que les modèles ne portent pas toutes les contraintes.
