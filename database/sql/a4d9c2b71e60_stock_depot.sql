-- Migration a4d9c2b71e60 : stock par dépôt, annulation et RLS.
-- Équivalent de « alembic upgrade head » depuis c63b90335318, à coller dans
-- Supabase > SQL Editor > Run. Utiliser l'un OU l'autre, pas les deux.
-- Exécuter ensuite stock_initial.sql, puis redémarrer les trois API.
begin;

-- Arrêt immédiat, sans rien modifier, si la base n'est pas à la version attendue.
do $$
begin
    if not exists (select 1 from alembic_version where version_num = 'c63b90335318') then
        raise exception 'Version de base inattendue : migration déjà appliquée ou étape manquante';
    end if;
end $$;

create table stock_depot (
    id             bigint generated always as identity primary key,
    point_depot_id bigint  not null references point_depot(id) on delete cascade,
    produit_id     bigint  not null references produit(id) on delete cascade,
    quantite       integer not null default 0,
    seuil_alerte   integer not null default 5,
    constraint uq_stock_depot_produit unique (point_depot_id, produit_id),
    constraint ck_stock_quantite check (quantite >= 0),
    constraint ck_stock_seuil check (seuil_alerte >= 0)
);

alter table livraison drop constraint if exists ck_statut;
alter table livraison drop constraint if exists livraison_statut_check;
alter table livraison add constraint ck_statut
    check (statut in ('en_attente', 'en_cours', 'livree', 'annulee'));

alter table stock_depot     enable row level security;
alter table parametre       enable row level security;
alter table alembic_version enable row level security;

update alembic_version set version_num = 'a4d9c2b71e60' where version_num = 'c63b90335318';

commit;
