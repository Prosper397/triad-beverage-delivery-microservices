"""Tests des endpoints /me et des listes de gestion du manager."""
import pytest

from conftest import (
    auth_headers_for,
    create_depot,
    create_produit,
    create_user,
)


@pytest.mark.parametrize(
    "service,role",
    [("client", "client"), ("agent", "agent"), ("manager", "manager")],
)
def test_me_renvoie_le_profil_du_role(make_client, service, role):
    client, module, Session = make_client(service)

    with Session() as db:
        user = create_user(db, role)
        headers = auth_headers_for(user.id, user.role)
        user_id = user.id
        nom = user.nom

    response = client.get("/me", headers=headers)
    assert response.status_code == 200
    body = response.json()
    assert body["id"] == user_id
    assert body["nom"] == nom
    assert body["role"] == role


def test_me_exige_un_jwt(make_client):
    client, module, Session = make_client("client")
    assert client.get("/me").status_code == 401


def test_manager_liste_clients_produits_et_depots(make_client):
    client, module, Session = make_client("manager")

    with Session() as db:
        manager = create_user(db, "manager")
        client_user = create_user(db, "client", telephone="90000031")
        produit = create_produit(db, nom="Coca-Cola 33cl")
        depot = create_depot(db, nom="Dépôt Lomé Centre")
        headers = auth_headers_for(manager.id, manager.role)
        manager_id = manager.id
        client_id = client_user.id
        produit_id = produit.id
        depot_id = depot.id

    clients = client.get("/clients", headers=headers)
    assert clients.status_code == 200
    ids = [row["id"] for row in clients.json()]
    assert client_id in ids
    assert manager_id not in ids

    produits = client.get("/produits", headers=headers)
    assert produits.status_code == 200
    assert any(row["id"] == produit_id and row["nom"] == "Coca-Cola 33cl" for row in produits.json())

    depots = client.get("/points-depot", headers=headers)
    assert depots.status_code == 200
    assert any(row["id"] == depot_id and row["nom"] == "Dépôt Lomé Centre" for row in depots.json())


def test_listes_manager_refusent_un_client(make_client):
    client, module, Session = make_client("manager")

    with Session() as db:
        client_user = create_user(db, "client")
        headers = auth_headers_for(client_user.id, client_user.role)

    for path in ("/clients", "/produits", "/points-depot"):
        response = client.get(path, headers=headers)
        assert response.status_code == 403, path


def test_agent_liste_tous_les_points_depot(make_client):
    client, _module, Session = make_client("agent")
    with Session() as db:
        agent = create_user(db, "agent")
        create_depot(db, nom="Dépôt B")
        create_depot(db, nom="Dépôt A")
        headers = auth_headers_for(agent.id, agent.role)

    assert client.get("/points-depot").status_code in (401, 403)
    reponse = client.get("/points-depot", headers=headers)
    assert reponse.status_code == 200
    assert [d["nom"] for d in reponse.json()] == ["Dépôt A", "Dépôt B"]
    assert {"latitude", "longitude", "adresse"} <= reponse.json()[0].keys()
