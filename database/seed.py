"""Script de données de test pour Triad-Beverage-Delivery.

Usage (depuis la racine du dépôt, Git Bash) :
    PYTHONPATH=. python database/seed.py

Idempotent : relancé plusieurs fois, il ne crée pas de doublons.
Un produit ou un point de dépôt déjà présent (repéré par son nom) garde son
identifiant ; ses autres champs sont réalignés sur les données ci-dessous.
Refusé si ENV=production.
"""
import os
import sys
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from common.database import SessionLocal
from common.models import PointDepot, Produit, StockDepot, Utilisateur
from common.security import hash_password

if os.getenv("ENV", "").strip().lower() == "production":
    print("ERREUR : le seed est interdit en production (ENV=production).", file=sys.stderr)
    sys.exit(1)


# --- Données de démo ---
# Coordonnées vérifiées sur OpenStreetMap (4 décimales, soit environ 10 m).
# Le premier dépôt sert de référence à seed_demo.py : ne pas le renommer.
DEPOTS = [
    {
        "nom": "Point de dépôt Lomé Centre",
        "adresse": "Boulevard du 13 Janvier, Lomé, Togo",
        "latitude": 6.1319,
        "longitude": 1.2228,
    },
    {
        "nom": "Point de dépôt Lomé Agoè",
        "adresse": "Boulevard Gnassingbé Eyadéma, Agoè-Nyivé, Togo",
        "latitude": 6.2346,
        "longitude": 1.2061,
    },
    {
        "nom": "Point de dépôt Kara",
        "adresse": "Kara, Préfecture de la Kozah, Togo",
        "latitude": 9.5511,
        "longitude": 1.1861,
    },
    {
        "nom": "Point de dépôt Sokodé",
        "adresse": "Rue de la Cathédrale, Sokodé, Togo",
        "latitude": 8.9833,
        "longitude": 1.1333,
    },
    {
        "nom": "Point de dépôt Atakpamé",
        "adresse": "Quartier Houdou, Atakpamé, Togo",
        "latitude": 7.5333,
        "longitude": 1.1167,
    },
    {
        "nom": "Point de dépôt Kpalimé",
        "adresse": "Kpalimé, Région des Plateaux, Togo",
        "latitude": 6.9,
        "longitude": 0.6333,
    },
    # Pour les testeurs situés en Côte d'Ivoire.
    {
        "nom": "Point de dépôt Abidjan",
        "adresse": "Deux-Plateaux, Cocody, Abidjan, Côte d'Ivoire",
        "latitude": 5.3599,
        "longitude": -4.0083,
    },
]

# Boissons vendues à Lomé. Prix de détail indicatifs en FCFA, à ajuster par le
# gestionnaire. Les trois premières sont référencées par seed_demo.py.
PRODUITS = [
    {
        "nom": "Coca-Cola 33cl",
        "type": "soda",
        "prix": Decimal("400.00"),
        "image_url": "/images/produits/cola-33cl.webp",
    },
    {
        "nom": "Sprite 33cl",
        "type": "soda",
        "prix": Decimal("400.00"),
        "image_url": "/images/produits/soda-citron.webp",
    },
    {
        "nom": "Jus d'orange 1L",
        "type": "jus",
        "prix": Decimal("1200.00"),
        "image_url": "/images/produits/jus-orange.webp",
    },
    {
        "nom": "Fanta Orange 33cl",
        "type": "soda",
        "prix": Decimal("400.00"),
        "image_url": "/images/produits/soda-orange.webp",
    },
    {
        "nom": "Coca-Cola 1,5L",
        "type": "soda",
        "prix": Decimal("1000.00"),
        "image_url": "/images/produits/soda-cola.webp",
    },
    {
        "nom": "Youki Cocktail 30cl",
        "type": "soda",
        "prix": Decimal("300.00"),
        "image_url": "/images/produits/soda-cocktail.webp",
    },
    {
        "nom": "Eau Vitale 1,5L",
        "type": "eau",
        "prix": Decimal("500.00"),
        "image_url": "/images/produits/eau-vitale.webp",
    },
    {
        "nom": "Eau Voltic 1,5L",
        "type": "eau",
        "prix": Decimal("500.00"),
        "image_url": "/images/produits/eau-voltic.webp",
    },
    {
        "nom": "Bissap 50cl",
        "type": "jus",
        "prix": Decimal("500.00"),
        "image_url": "/images/produits/jus-bissap.webp",
    },
    {
        "nom": "Gnamankoudji (gingembre) 50cl",
        "type": "jus",
        "prix": Decimal("500.00"),
        "image_url": "/images/produits/jus-gingembre.webp",
    },
    {
        "nom": "Jus d'ananas 50cl",
        "type": "jus",
        "prix": Decimal("600.00"),
        "image_url": "/images/produits/jus-ananas.webp",
    },
    {
        "nom": "Awooyo 33cl",
        "type": "biere",
        "prix": Decimal("450.00"),
        "image_url": "/images/produits/biere.webp",
    },
    {
        "nom": "Flag 33cl",
        "type": "biere",
        "prix": Decimal("450.00"),
        "image_url": "/images/produits/biere-flag.webp",
    },
    {
        "nom": "Red Bull 25cl",
        "type": "energisant",
        "prix": Decimal("1500.00"),
        "image_url": "/images/produits/energisant.webp",
    },
    {
        "nom": "Yogo 33cl",
        "type": "laitier",
        "prix": Decimal("500.00"),
        "image_url": "/images/produits/laitier.webp",
    },
]

UTILISATEURS = [
    {
        "nom": "Client Démo",
        "telephone": "90000001",
        "mot_de_passe": "client123",
        "role": "client",
    },
    {
        "nom": "Agent Démo",
        "telephone": "90000002",
        "mot_de_passe": "agent123",
        "role": "agent",
    },
    {
        "nom": "Manager Démo",
        "telephone": "90000003",
        "mot_de_passe": "manager123",
        "role": "manager",
    },
]


def seed_depots(db: Session) -> None:
    for data in DEPOTS:
        depot = db.scalar(
            select(PointDepot).where(PointDepot.nom == data["nom"]).order_by(PointDepot.id)
        )
        if depot:
            ecarts = [
                champ
                for champ in ("adresse", "latitude", "longitude")
                if getattr(depot, champ) != data[champ]
            ]
            for champ in ecarts:
                setattr(depot, champ, data[champ])
            if ecarts:
                print(f"[~] Point de dépôt mis à jour : {depot.nom} (id={depot.id}, {', '.join(ecarts)})")
            else:
                print(f"[=] Point de dépôt déjà présent : {depot.nom} (id={depot.id})")
            continue
        depot = PointDepot(**data)
        db.add(depot)
        db.flush()
        print(f"[+] Point de dépôt créé : {depot.nom} (id={depot.id})")


def seed_produits(db: Session) -> None:
    for data in PRODUITS:
        produit = db.scalar(
            select(Produit).where(Produit.nom == data["nom"]).order_by(Produit.id)
        )
        if produit:
            ecarts = [
                champ
                for champ in ("type", "prix", "image_url")
                if getattr(produit, champ) != data[champ]
            ]
            for champ in ecarts:
                setattr(produit, champ, data[champ])
            if ecarts:
                print(f"[~] Produit mis à jour : {produit.nom} (id={produit.id}, {', '.join(ecarts)})")
            else:
                print(f"[=] Produit déjà présent : {produit.nom} (id={produit.id})")
            continue
        produit = Produit(**data)
        db.add(produit)
        db.flush()
        print(f"[+] Produit créé : {produit.nom} (id={produit.id})")


def seed_stocks(db: Session) -> None:
    """Stock de départ (20 à 50 unités) ; un stock existant n'est jamais modifié."""
    existants = {
        (depot_id, produit_id)
        for depot_id, produit_id in db.execute(
            select(StockDepot.point_depot_id, StockDepot.produit_id)
        )
    }
    produits = db.scalars(select(Produit.id)).all()
    crees = 0
    for depot_id in db.scalars(select(PointDepot.id)).all():
        for produit_id in produits:
            if (depot_id, produit_id) in existants:
                continue
            # Même formule que database/sql/stock_initial.sql.
            quantite = 20 + (depot_id * 7 + produit_id * 11) % 31
            db.add(
                StockDepot(point_depot_id=depot_id, produit_id=produit_id, quantite=quantite)
            )
            crees += 1
    db.flush()
    print(f"[+] Stocks créés : {crees} (déjà présents : {len(existants)})")


def seed_utilisateurs(db: Session) -> None:
    for data in UTILISATEURS:
        user = db.scalar(
            select(Utilisateur).where(Utilisateur.telephone == data["telephone"])
        )
        if user:
            print(f"[=] Utilisateur déjà présent : {user.telephone} ({user.role}, id={user.id})")
            continue
        user = Utilisateur(
            nom=data["nom"],
            telephone=data["telephone"],
            mot_de_passe_hash=hash_password(data["mot_de_passe"]),
            role=data["role"],
        )
        db.add(user)
        db.flush()
        print(f"[+] Utilisateur créé : {user.telephone} ({user.role}, id={user.id})")


def main() -> None:
    db = SessionLocal()
    try:
        seed_depots(db)
        seed_produits(db)
        seed_stocks(db)
        seed_utilisateurs(db)
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

    print("\n=== Identifiants de démo ===")
    for u in UTILISATEURS:
        print(f"- {u['role']:<8} téléphone={u['telephone']}  mot de passe={u['mot_de_passe']}")
    for d in DEPOTS:
        print(f"- {d['nom']} ({d['latitude']}, {d['longitude']})")
    print("Fin du seed.")


if __name__ == "__main__":
    main()
