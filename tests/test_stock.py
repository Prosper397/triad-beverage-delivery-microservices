"""Stock par dépôt : réservation, réapprovisionnement, annulation et droits."""
from datetime import datetime, timezone
from types import SimpleNamespace

import pytest
from sqlalchemy import select

from common.attribution import attribuer_livraison
from common.models import Livraison, StockDepot
from conftest import (
    auth_headers, create_depot, create_ligne, create_livraison, create_produit,
    create_stock, create_user,
)

POSITION = {"latitude": 6.1319, "longitude": 1.2228}


async def _faux_publish(event):
    return True


@pytest.fixture
def boutique(make_client):
    """Un service, un utilisateur du rôle, un dépôt et un produit (10 en stock)."""

    def _ouvrir(service: str, quantite: int | None = 10):
        client, module, Session = make_client(service)
        if hasattr(module, "publish_event"):
            module.publish_event = _faux_publish
        with Session() as db:
            user = create_user(db, service)
            depot_id = create_depot(db).id
            produit_id = create_produit(db, nom="Coca-Cola").id
            if quantite is not None:
                create_stock(db, depot_id, produit_id, quantite)
            headers, user_id = auth_headers(user), user.id

        def stock(produit: int = produit_id) -> int | None:
            with Session() as db:
                return db.scalar(
                    select(StockDepot.quantite).where(
                        StockDepot.point_depot_id == depot_id, StockDepot.produit_id == produit
                    )
                )

        def commander(*quantites: int):
            return client.post(
                "/commandes",
                headers=headers,
                json={
                    "point_depot_id": depot_id,
                    "lignes": [{"produit_id": produit_id, "quantite": q} for q in quantites],
                    **POSITION,
                },
            )

        def livraison(**champs) -> int:
            """Livraison de 3 unités, déjà retirées du stock."""
            with Session() as db:
                livraison_id = create_livraison(db, point_depot_id=depot_id, **champs).id
                create_ligne(db, livraison_id, produit_id, quantite=3)
            return livraison_id

        return SimpleNamespace(
            client=client, Session=Session, headers=headers, user_id=user_id,
            depot_id=depot_id, produit_id=produit_id, stock=stock, commander=commander,
            livraison=livraison,
        )

    return _ouvrir


# -------- Commande client --------
def test_commande_decremente_le_stock(boutique):
    b = boutique("client")
    assert b.commander(4).status_code == 201
    assert b.stock() == 6
    # Le dépôt peut être vidé exactement.
    assert b.commander(6).status_code == 201
    assert b.stock() == 0


def test_commande_refusee_si_stock_insuffisant(boutique):
    b = boutique("client", quantite=2)
    # Deux lignes du même produit : c'est leur total qui compte.
    refus = b.commander(2, 1)
    assert refus.status_code == 409
    assert refus.json()["detail"] == "Stock insuffisant : Coca-Cola (2 en stock, 3 demandés)"
    assert b.stock() == 2
    with b.Session() as db:
        assert db.scalar(select(Livraison.id)) is None


def test_produit_jamais_approvisionne_est_en_rupture(boutique):
    b = boutique("client", quantite=None)
    assert b.commander(1).status_code == 409


def test_derniere_unite_vendue_une_seule_fois(boutique):
    b = boutique("client", quantite=1)
    assert [b.commander(1).status_code for _ in range(2)] == [201, 409]
    assert b.stock() == 0


def test_stock_du_depot_consultable_par_le_client(boutique):
    b = boutique("client")
    reponse = b.client.get(f"/points-depot/{b.depot_id}/stocks")
    assert reponse.json() == [{"produit_id": b.produit_id, "quantite": 10}]
    assert b.client.get("/points-depot/999999/stocks").status_code == 404


# -------- Annulation --------
def test_client_annule_et_le_stock_est_rendu_une_seule_fois(boutique):
    b = boutique("client")
    livraison_id = b.commander(4).json()["id"]
    url = f"/commandes/{livraison_id}/annuler"
    assert b.client.post(url, headers=b.headers).json()["statut"] == "annulee"
    assert b.stock() == 10
    assert b.client.post(url, headers=b.headers).status_code == 409
    assert b.stock() == 10


def test_client_ne_peut_annuler_ni_en_cours_ni_la_commande_d_un_autre(boutique):
    b = boutique("client")
    en_cours = b.livraison(client_id=b.user_id, statut="en_cours")
    d_un_autre = b.livraison(statut="en_attente")
    assert b.client.post(f"/commandes/{en_cours}/annuler", headers=b.headers).status_code == 409
    assert b.client.post(f"/commandes/{d_un_autre}/annuler", headers=b.headers).status_code == 404
    assert b.stock() == 10


def test_manager_annule_une_livraison_en_cours(boutique):
    b = boutique("manager")
    en_cours, livree = b.livraison(statut="en_cours"), b.livraison(statut="livree")
    assert b.client.post(f"/livraisons/{en_cours}/annuler", headers=b.headers).status_code == 200
    assert b.stock() == 13
    assert b.client.post(f"/livraisons/{livree}/annuler", headers=b.headers).status_code == 409
    assert b.stock() == 13


def test_livraison_annulee_ne_peut_etre_ni_prise_ni_livree(boutique):
    b = boutique("agent")
    livraison_id = b.livraison(statut="annulee", agent_id=b.user_id)
    reponse = b.client.post(
        f"/livraisons/{livraison_id}/livrer", headers=b.headers, json=POSITION
    )
    assert reponse.status_code == 409
    with b.Session() as db, pytest.raises(Exception, match="annulée"):
        attribuer_livraison(db, livraison_id, b.user_id)


def test_statistiques_sans_les_annulees(boutique):
    b = boutique("manager")
    maintenant = datetime.now(timezone.utc)
    b.livraison(statut="en_cours", date_heure=maintenant)
    b.livraison(statut="annulee", date_heure=maintenant)
    resume = b.client.get("/dashboard/summary", headers=b.headers).json()
    assert resume["livraisons_jour"] == 1


# -------- Vente directe de l'agent --------
def test_vente_directe_decremente_seulement_le_depot_choisi(boutique):
    b = boutique("agent")

    def vendre(quantite: int, **depot):
        lignes = [{"produit_id": b.produit_id, "quantite": quantite}]
        corps = {"client_telephone": "90000000", "lignes": lignes, **depot}
        return b.client.post("/ventes", headers=b.headers, json=corps).status_code

    assert vendre(3, point_depot_id=b.depot_id) == 201
    assert b.stock() == 7
    assert vendre(8, point_depot_id=b.depot_id) == 409
    assert vendre(50) == 201
    assert b.stock() == 7


# -------- Gestionnaire --------
def test_manager_reapprovisionne_et_corrige(boutique):
    b = boutique("manager", quantite=None)
    url = f"/stocks/{b.depot_id}/{b.produit_id}"
    assert b.client.get("/stocks", headers=b.headers).json()[0]["niveau"] == "rupture"

    ajout = b.client.post(f"{url}/reapprovisionner", headers=b.headers, json={"quantite": 10})
    assert (ajout.json()["quantite"], ajout.json()["niveau"]) == (10, "ok")
    b.client.post(f"{url}/reapprovisionner", headers=b.headers, json={"quantite": 5})
    assert b.stock() == 15

    corrige = b.client.put(url, headers=b.headers, json={"seuil_alerte": 20}).json()
    assert (corrige["quantite"], corrige["niveau"]) == (15, "bas")
    for corps in ({"quantite": -1}, {}):
        assert b.client.put(url, headers=b.headers, json=corps).status_code == 422
    refus = b.client.post(f"{url}/reapprovisionner", headers=b.headers, json={"quantite": 0})
    assert refus.status_code == 422


def test_stock_reserve_au_manager(boutique):
    b = boutique("manager")
    with b.Session() as db:
        client = auth_headers(create_user(db, "client"))
    url = f"/stocks/{b.depot_id}/{b.produit_id}"
    assert b.client.get("/stocks", headers=client).status_code == 403
    assert b.client.put(url, headers=client, json={"quantite": 99}).status_code == 403
    ajout = b.client.post(f"{url}/reapprovisionner", headers=client, json={"quantite": 1})
    assert ajout.status_code == 403
    assert b.stock() == 10
