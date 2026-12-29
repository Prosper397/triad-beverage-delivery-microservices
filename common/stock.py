"""Stock par dépôt : lecture, réservation, réapprovisionnement et annulation.

Aucune fonction ne valide la transaction, sauf ``annuler_livraison`` : le stock
et la commande sont enregistrés ensemble, ou pas du tout. Les lignes sont
toujours verrouillées par ``produit_id`` croissant, pour que deux commandes
simultanées ne se bloquent pas mutuellement.
"""
from collections import Counter
from collections.abc import Iterable, Mapping

from fastapi import HTTPException
from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .models import LigneLivraison, Livraison, PointDepot, Produit, StockDepot


def quantites_par_produit(lignes: Iterable) -> dict[int, int]:
    """Regroupe les lignes : un même produit peut apparaître plusieurs fois."""
    totaux: Counter[int] = Counter()
    for ligne in lignes:
        totaux[ligne.produit_id] += ligne.quantite
    return dict(totaux)


def stocks_du_depot(db: Session, depot_id: int) -> list[dict]:
    """Quantités du dépôt. Un produit absent de la liste est en rupture."""
    if not db.get(PointDepot, depot_id):
        raise HTTPException(status_code=404, detail="Point de dépôt introuvable")
    lignes = db.execute(
        select(StockDepot.produit_id, StockDepot.quantite)
        .where(StockDepot.point_depot_id == depot_id)
        .order_by(StockDepot.produit_id)
    )
    return [{"produit_id": produit_id, "quantite": quantite} for produit_id, quantite in lignes]


def _verrouiller(db: Session, depot_id: int, produit_ids: Iterable[int]) -> dict[int, StockDepot]:
    lignes = db.scalars(
        select(StockDepot)
        .where(StockDepot.point_depot_id == depot_id, StockDepot.produit_id.in_(list(produit_ids)))
        .order_by(StockDepot.produit_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    return {ligne.produit_id: ligne for ligne in lignes}


def reserver_stock(db: Session, depot_id: int, quantites: Mapping[int, int]) -> None:
    """Décrémente le stock du dépôt, ou refuse (409) en citant tous les produits manquants."""
    stocks = _verrouiller(db, depot_id, quantites)
    manques = []
    for produit_id, demandee in sorted(quantites.items()):
        disponible = stocks[produit_id].quantite if produit_id in stocks else 0
        if demandee > disponible:
            produit = db.get(Produit, produit_id)
            nom = produit.nom if produit else f"Produit {produit_id}"
            manques.append(f"{nom} ({disponible} en stock, {demandee} demandés)")
    if manques:
        db.rollback()
        raise HTTPException(status_code=409, detail=f"Stock insuffisant : {', '.join(manques)}")
    for produit_id, demandee in quantites.items():
        stocks[produit_id].quantite -= demandee


def ligne_verrouillee(db: Session, depot_id: int, produit_id: int) -> StockDepot:
    """Ligne de stock verrouillée, créée à zéro si elle n'existe pas encore."""
    ligne = _verrouiller(db, depot_id, [produit_id]).get(produit_id)
    if ligne:
        return ligne
    try:
        with db.begin_nested():
            db.add(StockDepot(point_depot_id=depot_id, produit_id=produit_id, quantite=0))
    except IntegrityError:
        pass  # créée au même moment par une autre requête
    return _verrouiller(db, depot_id, [produit_id])[produit_id]


def annuler_livraison(
    db: Session,
    livraison_id: int,
    statut_requis: str,
    refus: str,
    client_id: int | None = None,
) -> Livraison:
    """Annule la livraison, rend son stock au dépôt et valide la transaction.

    ``client_id`` limite l'annulation aux commandes de ce client. ``refus`` est
    le message renvoyé (409) si la livraison n'est plus au statut requis.
    """
    livraison = db.get(Livraison, livraison_id)
    if not livraison or (client_id is not None and livraison.client_id != client_id):
        raise HTTPException(status_code=404, detail="Livraison introuvable")

    # Condition et écriture en une requête : le stock n'est jamais rendu deux fois,
    # et un agent ne peut pas prendre ou livrer la commande au même moment.
    annulee = db.execute(
        update(Livraison)
        .where(Livraison.id == livraison_id, Livraison.statut == statut_requis)
        .values(statut="annulee")
        .execution_options(synchronize_session=False)
    )
    if annulee.rowcount != 1:
        db.rollback()
        db.refresh(livraison)
        deja = livraison.statut == "annulee"
        raise HTTPException(status_code=409, detail="Livraison déjà annulée" if deja else refus)

    if livraison.point_depot_id:
        lignes = db.scalars(
            select(LigneLivraison).where(LigneLivraison.livraison_id == livraison_id)
        )
        for produit_id, quantite in sorted(quantites_par_produit(lignes).items()):
            ligne_verrouillee(db, livraison.point_depot_id, produit_id).quantite += quantite
    db.commit()
    db.refresh(livraison)
    return livraison
