# Comparaison des modèles, migrations et `schema.sql`

> **Mise à jour du 29 décembre 2026, migration `a4d9c2b71e60`** : table `stock_depot`, statut `annulee` et RLS. Les trois sources ont été modifiées ensemble. Vérifié sur PostgreSQL 18 : `alembic check` ne signale aucun écart, et le script `database/sql/a4d9c2b71e60_stock_depot.sql` produit le même schéma que la migration.

Date : 3 décembre 2026. **Décision appliquée : option A.** `database/schema.sql` est la référence et `common/models.py` a été aligné dessus. Aucune migration n'a été ajoutée : la base locale issue des migrations décrivait déjà le bon schéma.

## Méthode

- Lecture de `common/models.py`.
- Lecture des deux migrations Alembic (`5d87f45c46b6` baseline, `7c1d2e3f4a5b` paramètres).
- Lecture de `database/schema.sql`.
- Comparaison automatique entre `Base.metadata` et la base PostgreSQL locale issue des migrations (`alembic check`, avec `compare_type=True`), complétée par une vérification manuelle des contraintes CHECK, qu'Alembic ne compare pas par défaut.

## Synthèse après alignement

| Élément | Modèles SQLAlchemy | Migrations Alembic | `schema.sql` | État |
|---|---|---|---|---|
| Tables | 7 tables | 7 tables | 7 tables | Conforme |
| Types texte | `Text` (TEXT) | `Text` (TEXT) | `text` (TEXT) | Conforme |
| Clés primaires | `BigInteger` + `Identity(always=True)` | `Identity(always=True)` | `generated always as identity` | Conforme |
| `utilisateur.telephone` | `unique=True` | `UniqueConstraint` | `unique` | Conforme |
| `utilisateur.role` | CHECK `ck_role` | CHECK `ck_role` | CHECK inline | Conforme |
| `utilisateur.deux_fa_actif` | `server_default=false` + défaut Python | `server_default=false` | `default false` | Conforme |
| `utilisateur.visite_3d_debloquee` (colonne conservée, plus utilisée) | `server_default=false` + défaut Python | `server_default=false` | `default false` | Conforme |
| `utilisateur.cree_le` | `server_default=now()` | `server_default=now()` | `default now()` | Conforme |
| `produit.prix` | `Numeric(12,2)` + CHECK `ck_produit_prix` | `Numeric(12,2)` + CHECK `ck_produit_prix` | `numeric(12,2)` + CHECK | Conforme |
| `produit.image_url` | `Text`, nullable | migration `c63b90335318` (`ADD COLUMN IF NOT EXISTS`) | `text` + `add column if not exists` | Conforme |
| `livraison.statut` | `server_default='en_attente'` + CHECK `ck_statut` | idem | idem | Conforme |
| Statuts autorisés | `en_attente`, `en_cours`, `livree`, `annulee` | idem | idem | Conforme |
| `livraison.montant_percu` | `server_default=0` + CHECK `ck_livraison_montant` | idem | idem | Conforme |
| `livraison.date_heure` | `server_default=now()` | `server_default=now()` | `default now()` | Conforme |
| `ligne_livraison.quantite` | `Integer` + CHECK `ck_ligne_quantite` | idem | idem | Conforme |
| `ligne_livraison.prix_unitaire` | `Numeric(12,2)` + CHECK `ck_ligne_prix` | idem | idem | Conforme |
| `ligne_livraison.livraison_id` | FK `ON DELETE CASCADE` | FK `ON DELETE CASCADE` | FK `ON DELETE CASCADE` | Conforme |
| Index `livraison` | 4 index (`agent`, `client`, `depot`, `statut`) | 4 index identiques | 4 index identiques | Conforme |
| `stock_depot` | unicité `uq_stock_depot_produit`, CHECK `ck_stock_quantite` et `ck_stock_seuil`, FK `ON DELETE CASCADE` | créée par `a4d9c2b71e60` | présente | Conforme |
| RLS `stock_depot`, `parametre` | non exprimé | activée par `a4d9c2b71e60` | activée | Conforme (`alembic_version` : migration seulement, Alembic crée cette table) |
| `parametre` | 2 colonnes, clé primaire `cle` | créée par la 2e migration | présente | Conforme |
| Nullabilité | conforme (`Mapped[...]` / `Optional`) | conforme | conforme | Conforme |
| Types flottants | `Float` | `Float` | `double precision` | Équivalent en PostgreSQL |
| Nommage des CHECK | tous nommés (`ck_*`) | tous nommés | `ck_statut` et `ck_stock_*` nommés, les autres générés par PostgreSQL | Écart de nommage uniquement, sans impact fonctionnel |
| Idempotence | non applicable | migrations à usage unique | `create table if not exists` | Différence d'exploitation, pas de schéma |

## Corrections appliquées aux modèles

1. **Contraintes CHECK** ajoutées : `ck_produit_prix` (`prix >= 0`), `ck_livraison_montant` (`montant_percu >= 0`), `ck_ligne_quantite` (`quantite > 0`), `ck_ligne_prix` (`prix_unitaire >= 0`).
2. **Index** ajoutés sur `livraison` : `idx_livraison_agent`, `idx_livraison_client`, `idx_livraison_depot`, `idx_livraison_statut`.
3. **Défauts serveur** ajoutés : `deux_fa_actif`, `visite_3d_debloquee`, `statut`, `montant_percu`. Les défauts Python sont conservés en complément.
4. **Clés IDENTITY** déclarées : `Identity(always=True)` sur les six clés primaires.
5. **Types texte** passés de `String` (VARCHAR) à `Text` (TEXT).

## Vérification

```bash
DATABASE_URL="postgresql+psycopg2://postgres@127.0.0.1:5432/triad_demo" \
  ./venv/Scripts/python.exe -m alembic check
# No new upgrade operations detected.
```

La base locale contient bien les six contraintes CHECK métier et les quatre index de `livraison`. Aucune migration n'était donc nécessaire : en ajouter une aurait dupliqué un schéma déjà présent.

## Point d'attention

`schema.sql` et les migrations décrivent le même schéma, mais `schema.sql` n'est pas exécuté par Alembic : il sert de référence pour le SQL Editor Supabase. Toute évolution future devra être répercutée aux deux endroits (modèles + migration, puis `schema.sql`).
