"""Tests des indicateurs et du détail des ventes du dashboard manager."""
from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest

from conftest import (
    auth_headers_for,
    create_depot,
    create_ligne,
    create_livraison,
    create_produit,
    create_user,
)


def test_summary_expose_les_kpis_de_la_semaine(make_client):
    client, module, Session = make_client("manager")
    now = datetime.now(timezone.utc)

    with Session() as db:
        manager = create_user(db, "manager")
        agent1 = create_user(db, "agent")
        agent2 = create_user(db, "agent")
        depot = create_depot(db)

        create_livraison(
            db, agent_id=agent1.id, point_depot_id=depot.id, statut="livree",
            montant_percu=Decimal("1000"), date_heure=now,
        )
        create_livraison(
            db, agent_id=agent1.id, point_depot_id=depot.id, statut="livree",
            montant_percu=Decimal("2000"),
            date_heure=now - timedelta(days=3),
        )
        create_livraison(
            db, agent_id=agent1.id, point_depot_id=depot.id, statut="livree",
            montant_percu=Decimal("5000"),
            date_heure=now - timedelta(days=10),
        )
        create_livraison(
            db, agent_id=agent2.id, point_depot_id=depot.id, statut="en_cours",
            montant_percu=Decimal("500"), date_heure=now,
        )
        headers = auth_headers_for(manager.id, manager.role)
        meilleur_nom = agent1.nom

    response = client.get("/dashboard/summary", headers=headers)
    assert response.status_code == 200
    body = response.json()

    assert body["chiffre_affaires_jour"] == pytest.approx(1000)
    assert body["chiffre_affaires_7j"] == pytest.approx(3000)
    assert body["evolution_7j_pct"] == -40.0
    assert body["livraisons_jour"] == 2
    assert body["livraisons_7j"] == 3
    assert body["livraisons_en_cours"] == 1
    assert body["nombre_agents"] == 2

    meilleur = body["meilleur_agent"]
    assert meilleur["nom"] == meilleur_nom
    assert meilleur["livraisons"] == 2
    assert meilleur["chiffre_affaires"] == pytest.approx(3000)


def test_ventes_contient_adresse_et_quantite(make_client):
    client, module, Session = make_client("manager")

    with Session() as db:
        manager = create_user(db, "manager")
        agent = create_user(db, "agent")
        depot = create_depot(db, adresse="Boulevard du 13 Janvier, Lomé")
        produit = create_produit(db)
        vente = create_livraison(
            db, agent_id=agent.id, point_depot_id=depot.id, statut="livree",
            montant_percu=Decimal("5000"),
        )
        create_ligne(db, vente.id, produit.id, quantite=3)
        create_ligne(db, vente.id, produit.id, quantite=2)
        headers = auth_headers_for(manager.id, manager.role)
        vente_id = vente.id
        agent_nom = agent.nom
        depot_nom = depot.nom

    response = client.get("/ventes", headers=headers)
    assert response.status_code == 200
    ligne = next(row for row in response.json() if row["id"] == vente_id)

    assert ligne["adresse"] == "Boulevard du 13 Janvier, Lomé"
    assert ligne["quantite"] == 5
    assert ligne["agent"] == agent_nom
    assert ligne["point_depot"] == depot_nom
