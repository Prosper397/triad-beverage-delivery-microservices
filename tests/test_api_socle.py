"""Tests du socle : authentification, distance et garde de rôle."""
from conftest import auth_headers, create_depot, create_user


def test_client_register_puis_login(make_client):
    client, module, Session = make_client("client")

    response = client.post(
        "/auth/register",
        json={
            "nom": "Client Test",
            "telephone": "90000010",
            "mot_de_passe": "client123",
        },
    )
    assert response.status_code == 201
    assert response.json()["role"] == "client"

    response = client.post(
        "/auth/login",
        json={"telephone": "90000010", "mot_de_passe": "client123"},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["role"] == "client"
    assert body["access_token"]


def test_register_refuse_un_telephone_deja_utilise(make_client):
    client, module, Session = make_client("client")
    with Session() as db:
        create_user(db, "client", telephone="90000011")

    response = client.post(
        "/auth/register",
        json={
            "nom": "Doublon",
            "telephone": "90000011",
            "mot_de_passe": "client123",
        },
    )
    assert response.status_code == 400
    assert "déjà utilisé" in response.json()["detail"]


def test_login_refute_un_compte_dun_autre_role(make_client):
    client, module, Session = make_client("client")
    with Session() as db:
        create_user(db, "agent", telephone="90000012", mot_de_passe="agent123")

    response = client.post(
        "/auth/login",
        json={"telephone": "90000012", "mot_de_passe": "agent123"},
    )
    assert response.status_code == 403


def test_distance_check_autorise_et_refuse(make_client):
    client, module, Session = make_client("client")
    with Session() as db:
        depot = create_depot(db)

    proche = client.post(
        "/distance/check",
        json={
            "point_depot_id": depot.id,
            "latitude": 6.1320,
            "longitude": 1.2230,
        },
    )
    assert proche.status_code == 200
    assert proche.json()["autorise"] is True
    # Le client dépend de la zone de livraison, plus de la limite de 1 km de l'agent.
    assert proche.json()["distance_max_km"] == 10

    loin = client.post(
        "/distance/check",
        json={
            "point_depot_id": depot.id,
            "latitude": 6.2000,
            "longitude": 1.3000,
        },
    )
    assert loin.status_code == 200
    assert loin.json()["autorise"] is False

    inconnu = client.post(
        "/distance/check",
        json={"point_depot_id": 999999, "latitude": 6.13, "longitude": 1.22},
    )
    assert inconnu.status_code == 404


def test_health_db_repond_pour_les_trois_services(make_client):
    for service in ("client", "manager", "agent"):
        client, module, Session = make_client(service)
        response = client.get("/health/db")
        assert response.status_code == 200, service
        assert response.json() == {"database": "ok"}


def test_dashboard_manager_exige_un_jwt_et_le_role_manager(make_client):
    client, module, Session = make_client("manager")
    with Session() as db:
        client_user = create_user(db, "client")

    sans_token = client.get("/dashboard/summary")
    assert sans_token.status_code == 401

    mauvais_role = client.get(
        "/dashboard/summary", headers=auth_headers(client_user)
    )
    assert mauvais_role.status_code == 403

    manager = create_user(Session(), "manager")
    autorise = client.get("/dashboard/summary", headers=auth_headers(manager))
    assert autorise.status_code == 200


def test_agent_register_et_login(make_client):
    client, module, Session = make_client("agent")

    created = client.post(
        "/auth/register",
        json={
            "nom": "Agent Test",
            "telephone": "90000013",
            "mot_de_passe": "agent123",
        },
    )
    assert created.status_code == 201
    assert created.json()["role"] == "agent"

    logged = client.post(
        "/auth/login",
        json={"telephone": "90000013", "mot_de_passe": "agent123"},
    )
    assert logged.status_code == 200
    assert logged.json()["role"] == "agent"
