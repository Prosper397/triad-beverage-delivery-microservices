"""Seeds : catalogue idempotent, identifiants conservés, seed_demo compatible."""
from decimal import Decimal
from pathlib import Path

import pytest
from conftest import create_depot, create_produit
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from common.database import Base
from common.models import LigneLivraison, Livraison, PointDepot, Produit, StockDepot
from common.stock import annuler_livraison
from database import seed, seed_demo

PUBLIC = Path(__file__).resolve().parents[1] / "frontend" / "public"


@pytest.fixture
def db():
    engine = create_engine("sqlite://", poolclass=StaticPool)
    Base.metadata.create_all(engine)
    with Session(engine, autoflush=False) as session:
        yield session
    engine.dispose()


def _catalogue(db) -> dict[str, int]:
    return {p.nom: p.id for p in db.scalars(select(Produit)).all()}


def test_seed_produits_idempotent(db):
    seed.seed_produits(db)
    db.commit()
    premier = _catalogue(db)
    seed.seed_produits(db)
    db.commit()

    assert 12 <= len(premier) <= 15
    assert _catalogue(db) == premier
    assert db.scalar(select(func.count(Produit.id))) == len(seed.PRODUITS)


def test_seed_met_a_jour_sans_changer_l_identifiant(db):
    ancien = create_produit(
        db, nom="Coca-Cola 33cl", type="autre", prix=Decimal("1.00"), image_url=None
    )
    hors_seed = create_produit(db, nom="Produit du gestionnaire")
    ancien_id, hors_seed_id = ancien.id, hors_seed.id

    seed.seed_produits(db)
    db.commit()

    produit = db.get(Produit, ancien_id)
    attendu = next(p for p in seed.PRODUITS if p["nom"] == "Coca-Cola 33cl")
    assert (produit.type, produit.prix, produit.image_url) == (
        attendu["type"],
        attendu["prix"],
        attendu["image_url"],
    )
    assert db.get(Produit, hors_seed_id).prix == Decimal("1000.00")


def test_seed_depots_idempotent_et_realigne(db):
    ancien = create_depot(
        db, nom="Point de dépôt Kara", adresse=None, latitude=0.0, longitude=0.0
    )
    ancien_id = ancien.id

    for _ in range(2):
        seed.seed_depots(db)
        db.commit()

    assert len(seed.DEPOTS) >= 6
    assert db.scalar(select(func.count(PointDepot.id))) == len(seed.DEPOTS)
    kara = db.get(PointDepot, ancien_id)
    assert (kara.latitude, kara.longitude) == (9.5511, 1.1861)
    assert kara.adresse


def test_images_du_seed_presentes():
    for produit in seed.PRODUITS:
        assert (PUBLIC / produit["image_url"].lstrip("/")).is_file(), produit["nom"]


def test_seed_demo_compatible_avec_le_catalogue(db):
    seed.seed_depots(db)
    seed.seed_produits(db)
    seed.seed_stocks(db)
    seed.seed_utilisateurs(db)
    db.commit()

    seed_demo.seed_demo(db)
    seed_demo.seed_demo(db)

    attendu = seed_demo.DEMO_COUNT + seed_demo.DEMO_ATTENTE_COUNT
    assert db.scalar(select(func.count(Livraison.id))) == attendu
    lome = db.scalar(select(PointDepot.id).where(PointDepot.nom == seed_demo.DEPOT_NOM))
    assert set(db.scalars(select(Livraison.point_depot_id))) == {lome}
    assert db.scalar(select(func.count(LigneLivraison.id))) == attendu * 3


def test_seed_demo_reserve_puis_rend_le_stock(db):
    seed.seed_depots(db)
    seed.seed_produits(db)
    seed.seed_stocks(db)
    seed.seed_utilisateurs(db)
    db.commit()

    def stocks() -> dict[tuple[int, int], int]:
        return {(s.point_depot_id, s.produit_id): s.quantite for s in db.scalars(select(StockDepot))}

    depart = stocks()
    for _ in range(2):  # relancer ne réserve pas deux fois
        seed_demo.seed_demo(db)
    # 3 livraisons en attente : (4, 2, 2), (2, 2, 2) et (5, 1, 1).
    assert sum(depart.values()) - sum(stocks().values()) == 21

    # Une livraison annulée a déjà rendu son stock.
    annulee = db.scalar(select(Livraison.id).where(Livraison.client_telephone == "DEMO-ATT-0001"))
    annuler_livraison(db, annulee, "en_attente", "refus")
    seed_demo.reset_demo(db)
    assert stocks() == depart


def test_seed_demo_sans_stock_ne_cree_rien(db):
    seed.seed_depots(db)
    seed.seed_produits(db)
    seed.seed_utilisateurs(db)
    db.commit()
    with pytest.raises(RuntimeError, match="Stock insuffisant"):
        seed_demo.seed_demo(db)
    assert db.scalar(select(func.count(Livraison.id))) == 0
