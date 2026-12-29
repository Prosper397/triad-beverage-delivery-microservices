"""Tests de l'administration gestionnaire : produits, dépôts et paramètres."""
from datetime import datetime, timezone
from decimal import Decimal

import pytest

from common.models import Parametre
from conftest import (
    auth_headers_for,
    create_depot,
    create_ligne,
    create_livraison,
    create_produit,
    create_user,
)


def test_crud_produits(make_client):
    client, module, Session = make_client("manager")

    with Session() as db:
        manager = create_user(db, "manager")
        headers = auth_headers_for(manager.id, manager.role)

    created = client.post(
        "/produits",
        json={"nom": "Thé glacé 50cl", "type": "thé", "prix": 750},
        headers=headers,
    )
    assert created.status_code == 201, created.text
    produit = created.json()
    assert produit["nom"] == "Thé glacé 50cl"
    assert produit["prix"] == pytest.approx(750)

    updated = client.put(
        f"/produits/{produit['id']}",
        json={"nom": "Thé glacé 50cl", "type": "thé", "prix": 900},
        headers=headers,
    )
    assert updated.status_code == 200, updated.text
    assert updated.json()["prix"] == pytest.approx(900)

    listed = client.get("/produits", headers=headers)
    assert listed.status_code == 200
    assert any(row["id"] == produit["id"] for row in listed.json())

    deleted = client.delete(f"/produits/{produit['id']}", headers=headers)
    assert deleted.status_code == 204
    assert all(row["id"] != produit["id"] for row in client.get("/produits", headers=headers).json())


def test_produit_image_url_creation_et_modification(make_client):
    client, module, Session = make_client("manager")

    with Session() as db:
        manager = create_user(db, "manager")
        headers = auth_headers_for(manager.id, manager.role)

    sans_image = client.post(
        "/produits",
        json={"nom": "Eau minérale", "type": "eau", "prix": 300},
        headers=headers,
    )
    assert sans_image.status_code == 201, sans_image.text
    assert sans_image.json()["image_url"] is None

    avec_image = client.post(
        "/produits",
        json={
            "nom": "Limonade",
            "type": "soda",
            "prix": 500,
            "image_url": "/images/produits/soda-citron.webp",
        },
        headers=headers,
    )
    assert avec_image.status_code == 201, avec_image.text
    produit = avec_image.json()
    assert produit["image_url"] == "/images/produits/soda-citron.webp"

    modifie = client.put(
        f"/produits/{produit['id']}",
        json={
            "nom": "Limonade",
            "type": "soda",
            "prix": 550,
            "image_url": "https://exemple.test/images/limonade.webp",
        },
        headers=headers,
    )
    assert modifie.status_code == 200, modifie.text
    assert modifie.json()["image_url"] == "https://exemple.test/images/limonade.webp"

    retire = client.put(
        f"/produits/{produit['id']}",
        json={"nom": "Limonade", "type": "soda", "prix": 550},
        headers=headers,
    )
    assert retire.status_code == 200, retire.text
    assert retire.json()["image_url"] is None


@pytest.mark.parametrize(
    "image_url",
    [
        "javascript:alert(1)",
        "data:image/png;base64,AAAA",
        "http://exemple.test/image.webp",
        "images/produits/soda-cola.webp",
        "/images/produits/../secret.webp",
        "https://" + "a" * 500,
    ],
)
def test_produit_image_url_invalide_refusee(make_client, image_url):
    client, module, Session = make_client("manager")

    with Session() as db:
        manager = create_user(db, "manager")
        headers = auth_headers_for(manager.id, manager.role)

    response = client.post(
        "/produits",
        json={
            "nom": "Produit invalide",
            "type": "soda",
            "prix": 100,
            "image_url": image_url,
        },
        headers=headers,
    )
    assert response.status_code == 422


def test_suppression_produit_utilisee_est_refusee(make_client):
    client, module, Session = make_client("manager")

    with Session() as db:
        manager = create_user(db, "manager")
        produit = create_produit(db)
        livraison = create_livraison(db)
        create_ligne(db, livraison.id, produit.id)
        headers = auth_headers_for(manager.id, manager.role)
        produit_id = produit.id

    response = client.delete(f"/produits/{produit_id}", headers=headers)
    assert response.status_code == 409


def test_crud_points_depot(make_client):
    client, module, Session = make_client("manager")

    with Session() as db:
        manager = create_user(db, "manager")
        headers = auth_headers_for(manager.id, manager.role)

    created = client.post(
        "/points-depot",
        json={
            "nom": "Dépôt Bè",
            "adresse": "Bè, Lomé",
            "latitude": 6.121,
            "longitude": 1.241,
        },
        headers=headers,
    )
    assert created.status_code == 201, created.text
    depot = created.json()
    assert depot["nom"] == "Dépôt Bè"

    updated = client.put(
        f"/points-depot/{depot['id']}",
        json={
            "nom": "Dépôt Bè Centre",
            "adresse": None,
            "latitude": 6.121,
            "longitude": 1.241,
        },
        headers=headers,
    )
    assert updated.status_code == 200, updated.text
    assert updated.json()["adresse"] is None

    deleted = client.delete(f"/points-depot/{depot['id']}", headers=headers)
    assert deleted.status_code == 204


def test_parametres_modifiables_par_le_manager(make_client):
    client, module, Session = make_client("manager")

    with Session() as db:
        manager = create_user(db, "manager")
        headers = auth_headers_for(manager.id, manager.role)

    initial = client.get("/parametres", headers=headers)
    assert initial.status_code == 200
    assert initial.json()["distance_max_km"] == pytest.approx(1)
    assert initial.json()["objectif_livraisons_jour"] == 12

    saved = client.put(
        "/parametres",
        json={"distance_max_km": 2.5, "objectif_livraisons_jour": 7},
        headers=headers,
    )
    assert saved.status_code == 200, saved.text
    assert saved.json()["distance_max_km"] == pytest.approx(2.5)
    assert saved.json()["objectif_livraisons_jour"] == 7

    with Session() as db:
        assert db.get(Parametre, "distance_max_km").valeur == "2.5"
        assert db.get(Parametre, "objectif_livraisons_jour").valeur == "7.0"


def test_le_client_utilise_la_zone_enregistree(make_client):
    client, module, Session = make_client("client")

    with Session() as db:
        user = create_user(db, "client")
        depot = create_depot(db)
        db.add(Parametre(cle="zone_livraison_km", valeur="2"))
        db.commit()
        headers = auth_headers_for(user.id, user.role)
        depot_id = depot.id

    # 0,0135° de latitude ≈ 1,5 km : dans la zone réduite à 2 km.
    response = client.post(
        "/distance/check",
        json={
            "point_depot_id": depot_id,
            "latitude": 6.1319 + 0.0135,
            "longitude": 1.2228,
        },
        headers=headers,
    )
    assert response.status_code == 200
    body = response.json()
    assert body["distance_max_km"] == pytest.approx(2)
    assert body["autorise"] is True


def test_zone_de_livraison_modifiable_par_le_manager(make_client):
    client, module, Session = make_client("manager")
    with Session() as db:
        manager = create_user(db, "manager")
        headers = auth_headers_for(manager.id, manager.role)

    assert client.get("/parametres", headers=headers).json()["zone_livraison_km"] == 10

    regles = {"distance_max_km": 1, "objectif_livraisons_jour": 12}
    modifie = client.put("/parametres", json={**regles, "zone_livraison_km": 8}, headers=headers)
    assert modifie.json()["zone_livraison_km"] == 8
    assert modifie.json()["distance_max_km"] == 1

    # Champ absent : la zone enregistrée est conservée.
    assert client.put("/parametres", json=regles, headers=headers).json()["zone_livraison_km"] == 8

    invalide = client.put("/parametres", json={**regles, "zone_livraison_km": 0}, headers=headers)
    assert invalide.status_code == 422


def test_l_agent_utilise_l_objectif_enregistre(make_client):
    client, module, Session = make_client("agent")

    with Session() as db:
        agent = create_user(db, "agent")
        depot = create_depot(db)
        db.add(Parametre(cle="objectif_livraisons_jour", valeur="4"))
        db.commit()
        for _ in range(2):
            create_livraison(
                db,
                agent_id=agent.id,
                point_depot_id=depot.id,
                statut="livree",
                montant_percu=Decimal("1000"),
                date_heure=datetime.now(timezone.utc),
            )
        headers = auth_headers_for(agent.id, agent.role)

    response = client.get("/objectifs", headers=headers)
    assert response.status_code == 200
    body = response.json()
    assert body["objectif_livraisons"] == 4
    assert body["pourcentage_objectif"] == 50


def test_admin_refuse_un_client(make_client):
    client, module, Session = make_client("manager")

    with Session() as db:
        user = create_user(db, "client")
        headers = auth_headers_for(user.id, user.role)

    assert client.get("/parametres", headers=headers).status_code == 403
    assert (
        client.post(
            "/produits",
            json={"nom": "Test", "type": "soda", "prix": 100},
            headers=headers,
        ).status_code
        == 403
    )
    assert (
        client.delete("/points-depot/1", headers=headers).status_code == 403
    )
