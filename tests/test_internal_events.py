"""Tests du canal interne signé et de la diffusion temps réel."""
import json
import time

from common.internal import signed_headers
from conftest import auth_headers, create_depot, create_produit, create_stock, create_user

EVENT = {
    "type": "commande_creee",
    "livraison_id": 42,
    "message": "Nouvelle commande #42",
    "data": {"montant_total": 1500},
}


def _post_event(client, event=EVENT, overrides=None):
    body = json.dumps(event, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    headers = {"Content-Type": "application/json", **signed_headers(body)}
    if overrides:
        headers.update(overrides)
    return client.post("/internal/events", content=body, headers=headers)


def test_signature_valide_est_acceptee(make_client):
    client, module, Session = make_client("manager")

    response = _post_event(client)
    assert response.status_code == 202
    assert response.json() == {"diffuse_a": 0}


def test_trame_sans_signature_est_refusee(make_client):
    client, module, Session = make_client("manager")

    response = client.post("/internal/events", json=EVENT)
    assert response.status_code == 401


def test_signature_alteree_est_refusee(make_client):
    client, module, Session = make_client("manager")

    response = _post_event(client, overrides={"X-Internal-Signature": "0" * 64})
    assert response.status_code == 401
    assert "invalide" in response.json()["detail"]


def test_signature_expiree_est_refusee(make_client):
    client, module, Session = make_client("manager")

    response = _post_event(
        client, overrides={"X-Internal-Timestamp": str(int(time.time()) - 400)}
    )
    assert response.status_code == 401
    assert "expirée" in response.json()["detail"]


def test_type_devenement_inconnu_est_refuse(make_client):
    client, module, Session = make_client("manager")

    response = _post_event(client, {**EVENT, "type": "inconnu"})
    assert response.status_code == 422


def test_evenement_diffuse_au_websocket_du_dashboard(make_client):
    client, module, Session = make_client("manager")
    manager = create_user(Session(), "manager")
    token = auth_headers(manager)["Authorization"].split(" ", 1)[1]

    with client.websocket_connect(f"/ws/dashboard?token={token}") as websocket:
        assert websocket.receive_json()["type"] == "connected"

        response = _post_event(client)
        assert response.status_code == 202
        assert response.json() == {"diffuse_a": 1}

        trame = websocket.receive_json()
        assert trame["type"] == "commande_creee"
        assert trame["livraison_id"] == 42
        assert trame["message"] == "Nouvelle commande #42"
        assert trame["data"]["montant_total"] == 1500


def test_commande_client_publie_un_evenement(make_client):
    client, module, Session = make_client("client")
    user = create_user(Session(), "client")
    depot = create_depot(Session())
    produit = create_produit(Session())
    create_stock(Session(), depot.id, produit.id)

    publies = []

    async def faux_publish(event):
        publies.append(event)
        return False  # une panne du manager ne doit pas annuler la commande

    module.publish_event = faux_publish

    response = client.post(
        "/commandes",
        headers=auth_headers(user),
        json={
            "point_depot_id": depot.id,
            "latitude": 6.1319,
            "longitude": 1.2228,
            "lignes": [{"produit_id": produit.id, "quantite": 2}],
        },
    )
    assert response.status_code == 201
    assert len(publies) == 1
    assert publies[0]["type"] == "commande_creee"
    assert publies[0]["data"]["montant_total"] == 2000


def test_vente_agent_publie_un_evenement(make_client):
    client, module, Session = make_client("agent")
    user = create_user(Session(), "agent")
    produit = create_produit(Session())

    publies = []

    async def faux_publish(event):
        publies.append(event)
        return True

    module.publish_event = faux_publish

    response = client.post(
        "/ventes",
        headers=auth_headers(user),
        json={
            "client_telephone": "90000099",
            "latitude": 6.1319,
            "longitude": 1.2228,
            "montant_percu": 2500,
            "lignes": [{"produit_id": produit.id, "quantite": 2}],
        },
    )
    assert response.status_code == 201
    assert len(publies) == 1
    assert publies[0]["type"] == "vente_creee"
    assert publies[0]["data"]["montant_percu"] == 2500
