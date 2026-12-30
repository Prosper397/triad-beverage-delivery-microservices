"""Données de démo pour le dashboard gestionnaire et l'espace agent.

Usage (depuis la racine du dépôt, Git Bash) :
    PYTHONPATH=. venv/Scripts/python.exe database/seed_demo.py
    PYTHONPATH=. venv/Scripts/python.exe database/seed_demo.py --reset

Crée 20 livraisons déjà terminées (dashboard) et 3 livraisons en attente,
non assignées, visibles dans « Livraisons disponibles » de l'agent.
Idempotent : repéré par le préfixe ``DEMO-`` sur ``client_telephone``,
le script ne crée que les livraisons manquantes. ``--reset`` supprime
uniquement ces livraisons (et leurs lignes), jamais les autres données.

Stock : les 3 livraisons en attente réservent leurs boissons dans le dépôt, comme
une vraie commande, et ``--reset`` les rend. Les 20 livraisons terminées sont un
historique antérieur au stock de départ : elles ne le modifient pas.
Refusé si ENV=production.
"""
import os
import sys
from argparse import ArgumentParser
from collections import Counter
from datetime import datetime, timedelta, timezone
from decimal import Decimal

if os.getenv("ENV", "").strip().lower() == "production":
    print("ERREUR : le seed est interdit en production (ENV=production).", file=sys.stderr)
    sys.exit(1)

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from common.database import SessionLocal
from common.models import LigneLivraison, Livraison, PointDepot, Produit, Utilisateur
from common.stock import ligne_verrouillee, quantites_par_produit, reserver_stock

# Marqueur reconnaissable : aucune livraison hors démo ne porte ce préfixe.
DEMO_PREFIX = "DEMO-"
DEMO_COUNT = 20
# Livraisons non assignées, visibles dans « Livraisons disponibles » de l'agent.
DEMO_ATTENTE_PREFIX = "DEMO-ATT-"
DEMO_ATTENTE_COUNT = 3

CLIENT_TELEPHONE = "90000001"
AGENT_TELEPHONE = "90000002"
DEPOT_NOM = "Point de dépôt Lomé Centre"
PRODUIT_NOMS = ("Coca-Cola 33cl", "Sprite 33cl", "Jus d'orange 1L")

# Quantités variant d'une livraison à l'autre, une ligne par produit.
QUANTITES = (
    (2, 1, 1),
    (3, 2, 1),
    (1, 3, 1),
    (4, 2, 2),
    (2, 2, 2),
    (5, 1, 1),
    (1, 4, 1),
    (3, 3, 2),
    (6, 2, 1),
    (2, 1, 3),
)


def parse_args() -> bool:
    parser = ArgumentParser(description="Seed de démo pour le dashboard manager")
    parser.add_argument(
        "--reset",
        action="store_true",
        help="supprime uniquement les livraisons DEMO- et leurs lignes",
    )
    return parser.parse_args().reset


def find_or_fail(db: Session, model, condition, label: str):
    row = db.scalar(select(model).where(condition))
    if row is None:
        raise RuntimeError(f"{label} introuvable : lancez d'abord database/seed.py")
    return row


def quantites_attente(index: int) -> tuple[int, ...]:
    """Quantités de la livraison en attente n° ``index``, une par produit."""
    return QUANTITES[(index + 3) % len(QUANTITES)]


def reserver_attente(db: Session, depot: PointDepot, produits: list[Produit], existants) -> None:
    """Retire du dépôt les boissons des livraisons en attente à créer, ou arrête le script."""
    besoins: Counter[int] = Counter()
    for index in range(DEMO_ATTENTE_COUNT):
        if f"{DEMO_ATTENTE_PREFIX}{index + 1:04d}" not in existants:
            for produit, quantite in zip(produits, quantites_attente(index)):
                besoins[produit.id] += quantite
    if not besoins:
        return
    try:
        reserver_stock(db, depot.id, besoins)
    except HTTPException as refus:
        raise RuntimeError(
            f"{refus.detail}. Aucune livraison créée : réapprovisionnez « {depot.nom} » "
            "ou lancez database/seed.py"
        ) from refus


def rendre_stock(db: Session, livraisons: list[Livraison]) -> None:
    """Rend le stock réservé ; une livraison annulée a déjà rendu le sien."""
    besoins: Counter[tuple[int, int]] = Counter()
    for livraison in livraisons:
        reservee = livraison.client_telephone.startswith(DEMO_ATTENTE_PREFIX)
        if reservee and livraison.statut != "annulee" and livraison.point_depot_id:
            for produit_id, quantite in quantites_par_produit(livraison.lignes).items():
                besoins[livraison.point_depot_id, produit_id] += quantite
    for (depot_id, produit_id), quantite in sorted(besoins.items()):
        ligne_verrouillee(db, depot_id, produit_id).quantite += quantite


def reset_demo(db: Session) -> None:
    livraisons = list(
        db.scalars(
            select(Livraison)
            .where(Livraison.client_telephone.startswith(DEMO_PREFIX))
            .with_for_update()
        ).all()
    )
    lignes = sum(len(livraison.lignes) for livraison in livraisons)

    if not livraisons:
        print("[=] Aucune livraison DEMO- à supprimer.")
        return

    rendre_stock(db, livraisons)
    for livraison in livraisons:
        db.delete(livraison)  # cascade ORM : supprime aussi ses LigneLivraison
    db.commit()
    print(
        f"[-] {len(livraisons)} livraison(s) DEMO- et {lignes} ligne(s) supprimées."
    )


def seed_demo(db: Session) -> None:
    client = find_or_fail(
        db, Utilisateur, Utilisateur.telephone == CLIENT_TELEPHONE, "Client de démo"
    )
    agent = find_or_fail(
        db, Utilisateur, Utilisateur.telephone == AGENT_TELEPHONE, "Agent de démo"
    )
    depot = find_or_fail(db, PointDepot, PointDepot.nom == DEPOT_NOM, "Point de dépôt")

    produits = [
        find_or_fail(db, Produit, Produit.nom == nom, f"Produit {nom!r}")
        for nom in PRODUIT_NOMS
    ]

    existants = set(
        db.scalars(
            select(Livraison.client_telephone).where(
                Livraison.client_telephone.startswith(DEMO_PREFIX)
            )
        ).all()
    )

    # En premier : si le stock manque, rien n'est créé.
    reserver_attente(db, depot, produits, existants)

    maintenant = datetime.now(timezone.utc)
    creees = 0

    for index in range(DEMO_COUNT):
        marqueur = f"{DEMO_PREFIX}{index + 1:04d}"
        if marqueur in existants:
            print(f"[=] Livraison déjà présente : {marqueur}")
            continue

        # Répartition sur les 7 derniers jours, avec des heures variées.
        jours_avant = index % 7
        heure = 8 + (index % 10)
        date_heure = (maintenant - timedelta(days=jours_avant)).replace(
            hour=heure, minute=(index * 7) % 60, second=0, microsecond=0
        )

        quantites = QUANTITES[index % len(QUANTITES)]
        lignes = [
            (produit, quantite)
            for produit, quantite in zip(produits, quantites)
        ]
        montant = sum(
            (produit.prix or Decimal("0")) * Decimal(quantite)
            for produit, quantite in lignes
        )

        livraison = Livraison(
            client_id=client.id,
            agent_id=agent.id,
            client_telephone=marqueur,
            point_depot_id=depot.id,
            statut="livree",
            latitude=depot.latitude,
            longitude=depot.longitude,
            montant_percu=montant,
            date_heure=date_heure,
        )
        livraison.lignes = [
            LigneLivraison(
                produit_id=produit.id,
                quantite=quantite,
                prix_unitaire=produit.prix,
            )
            for produit, quantite in lignes
        ]
        db.add(livraison)
        creees += 1
        print(f"[+] {marqueur} : {montant} FCFA ({date_heure:%d/%m %H:%M})")

    attente_creees = 0
    for index in range(DEMO_ATTENTE_COUNT):
        marqueur = f"{DEMO_ATTENTE_PREFIX}{index + 1:04d}"
        if marqueur in existants:
            print(f"[=] Livraison en attente déjà présente : {marqueur}")
            continue

        # Aujourd'hui, à des heures différentes, pour apparaître dans la tournée.
        date_heure = maintenant.replace(
            hour=9 + index * 2,
            minute=(index * 11) % 60,
            second=0,
            microsecond=0,
        )
        quantites = quantites_attente(index)
        lignes = [
            (produit, quantite)
            for produit, quantite in zip(produits, quantites)
        ]
        montant = sum(
            (produit.prix or Decimal("0")) * Decimal(quantite)
            for produit, quantite in lignes
        )

        livraison = Livraison(
            client_id=client.id,
            agent_id=None,
            client_telephone=marqueur,
            point_depot_id=depot.id,
            statut="en_attente",
            latitude=depot.latitude,
            longitude=depot.longitude,
            montant_percu=montant,
            date_heure=date_heure,
        )
        livraison.lignes = [
            LigneLivraison(
                produit_id=produit.id,
                quantite=quantite,
                prix_unitaire=produit.prix,
            )
            for produit, quantite in lignes
        ]
        db.add(livraison)
        attente_creees += 1
        print(f"[+] {marqueur} en attente : {montant} FCFA ({date_heure:%d/%m %H:%M})")

    db.commit()
    print(
        f"\n=== Terminé : {creees + attente_creees} livraison(s) créée(s) "
        f"dont {attente_creees} en attente, "
        f"{DEMO_COUNT + DEMO_ATTENTE_COUNT - creees - attente_creees} déjà présente(s). ==="
    )


def main() -> None:
    reset = parse_args()
    db = SessionLocal()
    try:
        if reset:
            reset_demo(db)
        else:
            seed_demo(db)
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    main()
