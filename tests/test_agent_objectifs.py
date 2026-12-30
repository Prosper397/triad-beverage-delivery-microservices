"""Tests des objectifs agent, de la tournée du jour et du contrôle GPS."""
from datetime import datetime, timedelta, timezone
from decimal import Decimal

from conftest import auth_headers_for, create_depot, create_livraison, create_user


def test_objectifs_du_jour(make_client):
    client, module, Session = make_client("agent")
    now = datetime.now(timezone.utc)

    with Session() as db:
        agent = create_user(db, "agent")
        headers = auth_headers_for(agent.id, agent.role)
        create_livraison(
            db, agent_id=agent.id, statut="livree",
            montant_percu=Decimal("67500"), date_heure=now,
        )
        create_livraison(
            db, agent_id=agent.id, statut="livree",
            montant_percu=Decimal("12500"), date_heure=now - timedelta(days=1),
        )
        create_livraison(
            db, agent_id=agent.id, statut="en_cours",
            montant_percu=Decimal("9000"), date_heure=now,
        )

    response = client.get("/objectifs", headers=headers)
    assert response.status_code == 200
    body = response.json()

    assert body["ventes_jour"] == 1
    assert body["livraisons_faites_jour"] == 1
    assert body["chiffre_affaires_jour"] == 67500
    assert body["livraisons_en_cours"] == 1
    assert body["objectif_livraisons"] == 12
    assert body["pourcentage_objectif"] == 8


def test_tournee_ne_contient_que_les_livraisons_du_jour(make_client):
    client, module, Session = make_client("agent")
    now = datetime.now(timezone.utc)

    with Session() as db:
        agent = create_user(db, "agent")
        headers = auth_headers_for(agent.id, agent.role)
        aujourd_hui = create_livraison(
            db, agent_id=agent.id, statut="en_attente", date_heure=now
        )
        hier = create_livraison(
            db, agent_id=agent.id, statut="en_attente",
            date_heure=now - timedelta(days=1),
        )
        aujourd_hui_id = aujourd_hui.id
        hier_id = hier.id

    response = client.get("/tournee", headers=headers)
    assert response.status_code == 200
    ids = [row["id"] for row in response.json()]
    assert aujourd_hui_id in ids
    assert hier_id not in ids


def test_tournee_expose_les_coordonnees_du_depot(make_client):
    client, module, Session = make_client("agent")
    now = datetime.now(timezone.utc)

    with Session() as db:
        agent = create_user(db, "agent")
        headers = auth_headers_for(agent.id, agent.role)
        depot = create_depot(
            db,
            nom="Dépôt carte",
            adresse="Rue du port",
            latitude=6.21,
            longitude=1.33,
        )
        create_livraison(
            db, agent_id=agent.id, point_depot_id=depot.id,
            statut="en_attente", date_heure=now,
        )
        depot_id = depot.id

    response = client.get("/tournee", headers=headers)
    assert response.status_code == 200
    livraison = response.json()[0]
    assert livraison["point_depot_id"] == depot_id
    assert livraison["point_depot"] == "Dépôt carte"
    assert livraison["depot_adresse"] == "Rue du port"
    assert livraison["depot_latitude"] == 6.21
    assert livraison["depot_longitude"] == 1.33


def test_livrer_refuse_une_position_trop_eloignee(make_client):
    client, module, Session = make_client("agent")
    now = datetime.now(timezone.utc)

    with Session() as db:
        agent = create_user(db, "agent")
        headers = auth_headers_for(agent.id, agent.role)
        depot = create_depot(db, latitude=6.1319, longitude=1.2228)
        livraison = create_livraison(
            db, agent_id=agent.id, point_depot_id=depot.id,
            statut="en_cours", date_heure=now,
        )
        livraison_id = livraison.id

    async def faux_publish(event):
        return True

    module.publish_event = faux_publish

    loin = client.post(
        f"/livraisons/{livraison_id}/livrer?latitude=6.3&longitude=1.4",
        headers=headers,
    )
    assert loin.status_code == 400
    assert "éloignée" in loin.json()["detail"]

    incomplet = client.post(
        f"/livraisons/{livraison_id}/livrer?latitude=6.1319",
        headers=headers,
    )
    assert incomplet.status_code == 400

    proche = client.post(
        f"/livraisons/{livraison_id}/livrer?latitude=6.132&longitude=1.223",
        headers=headers,
    )
    assert proche.status_code == 200
    assert proche.json()["statut"] == "livree"
    assert proche.json()["latitude"] == 6.132


def test_cycle_livraison_terminee(make_client):
    client, module, Session = make_client("agent")
    now = datetime.now(timezone.utc)

    async def faux_publish(event):
        return True

    module.publish_event = faux_publish

    with Session() as db:
        agent = create_user(db, "agent")
        acheteur = create_user(db, "client")
        headers = auth_headers_for(agent.id, agent.role)
        depot = create_depot(db, latitude=6.1319, longitude=1.2228)
        # Commande passée un autre jour : elle doit rester terminable.
        commande_id = create_livraison(
            db, client_id=acheteur.id, point_depot_id=depot.id,
            statut="en_attente", date_heure=now - timedelta(days=3),
        ).id
        vente_id = create_livraison(
            db, agent_id=agent.id, statut="livree", date_heure=now
        ).id

    def ids(chemin):
        reponse = client.get(chemin, headers=headers)
        assert reponse.status_code == 200
        return [ligne["id"] for ligne in reponse.json()]

    assert ids("/livraisons/disponibles") == [commande_id]
    client.post(f"/livraisons/{commande_id}/prendre", headers=headers)
    assert ids("/livraisons/disponibles") == []
    assert ids("/tournee") == [commande_id]
    assert ids("/livraisons/terminees") == []
    assert ids("/mes-ventes") == [vente_id]

    url = f"/livraisons/{commande_id}/livrer"
    refus = client.post(f"{url}?latitude=6.3&longitude=1.4", headers=headers)
    assert refus.status_code == 400
    assert ids("/tournee") == [commande_id]

    reussite = client.post(f"{url}?latitude=6.132&longitude=1.223", headers=headers)
    assert reussite.json()["statut"] == "livree"
    assert ids("/livraisons/disponibles") == []
    assert ids("/tournee") == []
    assert ids("/livraisons/terminees") == [commande_id]
    assert ids("/mes-ventes") == [vente_id]
