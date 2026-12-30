-- Stock initial : 20 à 50 unités par produit et par dépôt, seuil d'alerte 5.
-- Relançable : une ligne de stock existante n'est jamais modifiée.
insert into stock_depot (point_depot_id, produit_id, quantite, seuil_alerte)
select d.id, p.id, 20 + (d.id * 7 + p.id * 11) % 31, 5
from point_depot d
cross join produit p
on conflict (point_depot_id, produit_id) do nothing;

-- Contrôle : autant de lignes que dépôts x produits, quantités entre 20 et 50.
select count(*) as lignes, min(quantite) as minimum, max(quantite) as maximum
from stock_depot;
