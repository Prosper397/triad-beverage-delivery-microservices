"""Assignation manuelle d'une livraison par le gestionnaire."""
import pytest

from common.models import Livraison
from conftest import auth_headers, create_livraison, create_user


@pytest.fixture
def service(make_client):
    client, module, Session = make_client("manager")
    with Session() as db:
        headers = auth_headers(create_user(db, "manager"))
        agent_id = create_user(db, "agent", nom="Kossi").id
    diffuses = []

    async def faux_broadcast(message):
        diffuses.append(message)

    module.ws_manager.broadcast = faux_broadcast

    def assigner(livraison_id, agent=agent_id, entetes=headers):
        return client.post(
            f"/livraisons/{livraison_id}/assigner", json={"agent_id": agent}, headers=entetes
        )

    return assigner, Session, agent_id, diffuses


def test_assignation_passe_en_cours_et_previent_le_dashboard(service):
    assigner, Session, agent_id, diffuses = service
    with Session() as db:
        livraison_id = create_livraison(db).id

    reponse = assigner(livraison_id)
    assert reponse.status_code == 200, reponse.text
    assert reponse.json()["statut"] == "en_cours"
    assert reponse.json()["avertissement"] is None
    with Session() as db:
        livraison = db.get(Livraison, livraison_id)
        assert (livraison.statut, livraison.agent_id) == ("en_cours", agent_id)
    assert [m["type"] for m in diffuses] == ["livraison_statut"]
    assert diffuses[0]["livraison_id"] == livraison_id
    assert "Kossi" in diffuses[0]["message"]


@pytest.mark.parametrize("role", ["agent", "client"])
def test_assignation_reservee_au_manager(service, role):
    assigner, Session, _, diffuses = service
    with Session() as db:
        intrus = auth_headers(create_user(db, role))
        livraison_id = create_livraison(db).id

    assert assigner(livraison_id, entetes=intrus).status_code == 403
    assert assigner(livraison_id, entetes={}).status_code == 401
    assert diffuses == []


@pytest.mark.parametrize("statut", ["en_cours", "livree"])
def test_assignation_refusee_si_pas_en_attente(service, statut):
    assigner, Session, _, diffuses = service
    with Session() as db:
        autre_id = create_user(db, "agent").id
        livraison_id = create_livraison(db, statut=statut, agent_id=autre_id).id

    assert assigner(livraison_id).status_code == 409
    assert assigner(999_999).status_code == 404
    with Session() as db:
        assert db.get(Livraison, livraison_id).agent_id == autre_id
    assert diffuses == []


def test_assignation_refusee_si_le_compte_n_est_pas_un_agent(service):
    assigner, Session, _, _ = service
    with Session() as db:
        client_id = create_user(db, "client").id
        livraison_id = create_livraison(db).id

    for compte in (client_id, 999_999):
        refus = assigner(livraison_id, agent=compte)
        assert refus.status_code == 404
        assert refus.json()["detail"] == "Agent introuvable"
    with Session() as db:
        assert db.get(Livraison, livraison_id).statut == "en_attente"


def test_agent_au_plafond_est_assigne_avec_avertissement(service):
    assigner, Session, agent_id, _ = service
    with Session() as db:
        for _ in range(3):
            create_livraison(db, agent_id=agent_id, statut="en_cours")
        livraison_id = create_livraison(db).id

    reponse = assigner(livraison_id)
    assert reponse.status_code == 200
    assert "4 livraisons en cours" in reponse.json()["avertissement"]
