"""Zone de livraison côté client (10 km) et confirmation près du client (1 km)."""
import pytest

from conftest import (
    auth_headers, create_depot, create_livraison, create_produit, create_stock, create_user,
)

DEPOT = {"latitude": 6.1319, "longitude": 1.2228}
# 0,045° de latitude ≈ 5 km au nord du dépôt.
CLIENT_A_5_KM = {"latitude": 6.1769, "longitude": 1.2228}
CLIENT_A_20_KM = {"latitude": 6.3119, "longitude": 1.2228}


async def _faux_publish(event):
    return True


@pytest.fixture
def commander(make_client):
    client, module, Session = make_client("client")
    module.publish_event = _faux_publish
    with Session() as db:
        headers = auth_headers(create_user(db, "client"))
        depot_id = create_depot(db, **DEPOT).id
        produit_id = create_produit(db).id
        create_stock(db, depot_id, produit_id)

    def _commander(position):
        return client.post(
            "/commandes",
            headers=headers,
            json={
                "point_depot_id": depot_id,
                "lignes": [{"produit_id": produit_id, "quantite": 1}],
                **position,
            },
        )

    return _commander


def test_commande_acceptee_dans_la_zone(commander):
    assert commander(CLIENT_A_5_KM).status_code == 201


def test_commande_refusee_hors_zone(commander):
    refus = commander(CLIENT_A_20_KM)
    assert refus.status_code == 400
    assert "zone de livraison" in refus.json()["detail"]


def test_commande_exige_la_position_du_client(commander):
    assert commander({}).status_code == 422
    assert commander({"latitude": 6.13}).status_code == 422


@pytest.fixture
def livrer(make_client):
    client, module, Session = make_client("agent")
    module.publish_event = _faux_publish
    with Session() as db:
        agent = create_user(db, "agent")
        headers = auth_headers(agent)
        livraison_id = create_livraison(
            db, agent_id=agent.id, point_depot_id=create_depot(db, **DEPOT).id,
            statut="en_cours", **CLIENT_A_5_KM,
        ).id
    return lambda position: client.post(
        f"/livraisons/{livraison_id}/livrer", params=position, headers=headers
    )


def test_agent_au_depot_mais_loin_du_client_est_refuse(livrer):
    refus = livrer(DEPOT)
    assert refus.status_code == 400
    assert "éloignée du client" in refus.json()["detail"]


def test_agent_pres_du_client_peut_confirmer(livrer):
    reussite = livrer({"latitude": 6.1770, "longitude": 1.2230})
    assert reussite.status_code == 200
    assert reussite.json()["statut"] == "livree"
