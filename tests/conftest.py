"""Configuration pytest : variables d'environnement et fixtures partagées.

Les variables doivent être définies AVANT tout import de ``common.database``,
``common.security`` ou ``common.internal`` : ces modules lisent la configuration
au moment de leur import.
"""
import importlib.util
import itertools
import os
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

os.environ["JWT_SECRET"] = "test-jwt-secret-factice-non-production"
os.environ["DATABASE_URL"] = "sqlite:///:memory:"
os.environ["INTERNAL_API_SECRET"] = "test-secret-interne-factice"
os.environ["MANAGER_URL"] = "http://manager:8000"
os.environ["OBJECTIF_LIVRAISONS_JOUR"] = "12"
os.environ["ENV"] = "test"

from common.database import Base, get_db  # noqa: E402
from common.models import (  # noqa: E402
    LigneLivraison,
    Livraison,
    PointDepot,
    Produit,
    StockDepot,
    Utilisateur,
)
from common.security import create_access_token, hash_password  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
SERVICES = {
    "client": ("microservice-client", "service_client_test"),
    "manager": ("microservice-manager", "service_manager_test"),
    "agent": ("microservice-agent", "service_agent_test"),
}

# Les clés primaires sont de type BigInteger : SQLite ne les auto-incrémente pas.
# Un écouteur attribue donc un identifiant avant chaque insertion, y compris
# quand c'est le code applicatif (register, commandes, ventes...) qui insère.
_ids = itertools.count(1)


def _assign_sqlite_id(mapper, connection, target) -> None:
    if getattr(target, "id", None) is None:
        target.id = next(_ids)


for _model in (Utilisateur, PointDepot, Produit, Livraison, LigneLivraison, StockDepot):
    event.listen(_model, "before_insert", _assign_sqlite_id)


def _load_service_main(service: str, suffix: int):
    directory, module_name = SERVICES[service]
    path = ROOT / directory / "main.py"
    spec = importlib.util.spec_from_file_location(
        f"{module_name}_{suffix}", path
    )
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


@pytest.fixture
def make_client():
    """Construit un TestClient isolé, avec une base SQLite par test."""
    created = []

    def _make(service: str):
        module = _load_service_main(service, next(_ids))
        # StaticPool : une seule connexion partagée avec les threads du TestClient.
        engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(engine)
        session_factory = sessionmaker(bind=engine, autoflush=False, autocommit=False)

        def _override_get_db():
            db = session_factory()
            try:
                yield db
            finally:
                db.close()

        module.app.dependency_overrides[get_db] = _override_get_db
        client = TestClient(module.app)
        created.append((module, engine))
        return client, module, session_factory

    yield _make

    for module, engine in created:
        module.app.dependency_overrides.clear()
        if hasattr(module, "ws_manager"):
            module.ws_manager.active.clear()
        engine.dispose()


def create_user(session, role: str, **kwargs) -> Utilisateur:
    user_id = next(_ids)
    defaults = {
        "id": user_id,
        "nom": kwargs.pop("nom", f"{role}-{user_id}"),
        "telephone": kwargs.pop("telephone", f"user{user_id}"),
        "mot_de_passe_hash": hash_password(kwargs.pop("mot_de_passe", "test123")),
        "role": role,
    }
    defaults.update(kwargs)
    user = Utilisateur(**defaults)
    session.add(user)
    session.commit()
    session.refresh(user)
    return user


def create_depot(session, **kwargs) -> PointDepot:
    defaults = {
        "id": next(_ids),
        "nom": "Dépôt test",
        "adresse": "Lomé, Togo",
        "latitude": 6.1319,
        "longitude": 1.2228,
    }
    defaults.update(kwargs)
    depot = PointDepot(**defaults)
    session.add(depot)
    session.commit()
    session.refresh(depot)
    return depot


def create_produit(session, **kwargs) -> Produit:
    defaults = {
        "id": next(_ids),
        "nom": "Boisson test",
        "type": "soda",
        "prix": Decimal("1000.00"),
    }
    defaults.update(kwargs)
    produit = Produit(**defaults)
    session.add(produit)
    session.commit()
    session.refresh(produit)
    return produit


def create_stock(session, depot_id: int, produit_id: int, quantite: int = 10, **kwargs) -> StockDepot:
    stock = StockDepot(
        point_depot_id=depot_id, produit_id=produit_id, quantite=quantite, **kwargs
    )
    session.add(stock)
    session.commit()
    session.refresh(stock)
    return stock


def create_livraison(session, **kwargs) -> Livraison:
    defaults = {
        "id": next(_ids),
        "client_telephone": "90000000",
        "statut": "en_attente",
        "montant_percu": Decimal("0"),
        "date_heure": datetime.now(timezone.utc),
    }
    defaults.update(kwargs)
    livraison = Livraison(**defaults)
    session.add(livraison)
    session.commit()
    session.refresh(livraison)
    return livraison


def create_ligne(session, livraison_id: int, produit_id: int, **kwargs) -> LigneLivraison:
    defaults = {
        "id": next(_ids),
        "livraison_id": livraison_id,
        "produit_id": produit_id,
        "quantite": 2,
        "prix_unitaire": Decimal("1000.00"),
    }
    defaults.update(kwargs)
    ligne = LigneLivraison(**defaults)
    session.add(ligne)
    session.commit()
    session.refresh(ligne)
    return ligne


def auth_headers_for(user_id: int, role: str) -> dict[str, str]:
    """Jwt complet à partir d'un identifiant et d'un rôle."""
    token = create_access_token(SimpleNamespace(id=user_id, role=role))
    return {"Authorization": f"Bearer {token}"}


def auth_headers(user) -> dict[str, str]:
    """Jwt complet pour un utilisateur fictif."""
    return auth_headers_for(user.id, user.role)


def pending_2fa_token(user) -> str:
    """Jeton temporaire émis avant validation du code TOTP."""
    return create_access_token(
        SimpleNamespace(id=user.id, role=user.role), extra={"pending_2fa": True}
    )
