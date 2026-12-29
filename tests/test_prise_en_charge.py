"""Prise en charge par l'agent : unicité, plafond, statut et tri par proximité."""
import pytest

from common import attribution
from common.models import Livraison, Parametre
from conftest import auth_headers, create_depot, create_livraison, create_user


@pytest.fixture
def service(make_client):
    client, module, Session = make_client("agent")

    async def faux_publish(event):
        return True

    module.publish_event = faux_publish
    return client, Session


def _prendre(client, livraison_id, headers):
    return client.post(f"/livraisons/{livraison_id}/prendre", headers=headers)


def test_une_livraison_prise_est_refusee_aux_autres_agents(service):
    client, Session = service
    with Session() as db:
        premier, second = create_user(db, "agent"), create_user(db, "agent")
        premier_id = premier.id
        entetes = auth_headers(premier), auth_headers(second)
        livraison_id = create_livraison(db).id

    assert _prendre(client, livraison_id, entetes[0]).status_code == 200
    refus = _prendre(client, livraison_id, entetes[1])
    assert refus.status_code == 409
    assert refus.json()["detail"] == "Livraison déjà prise"
    with Session() as db:
        assert db.get(Livraison, livraison_id).agent_id == premier_id


def test_prise_simultanee_un_seul_agent_gagne(service, monkeypatch):
    """Un rival prend la livraison après la lecture, juste avant l'écriture."""
    client, Session = service
    with Session() as db:
        agent, rival = create_user(db, "agent"), create_user(db, "agent")
        headers, rival_id = auth_headers(agent), rival.id
        livraison_id = create_livraison(db).id

    def compter_pendant_que_le_rival_prend(db, agent_id):
        with Session() as autre:
            livraison = autre.get(Livraison, livraison_id)
            livraison.agent_id, livraison.statut = rival_id, "en_cours"
            autre.commit()
        return 0

    monkeypatch.setattr(attribution, "compter_en_cours", compter_pendant_que_le_rival_prend)
    assert _prendre(client, livraison_id, headers).status_code == 409
    with Session() as db:
        assert db.get(Livraison, livraison_id).agent_id == rival_id


def test_plafond_de_trois_livraisons_en_cours(service):
    client, Session = service
    with Session() as db:
        headers = auth_headers(create_user(db, "agent"))
        ids = [create_livraison(db).id for _ in range(4)]

    assert client.get("/objectifs", headers=headers).json()["max_livraisons_en_cours"] == 3
    assert [_prendre(client, i, headers).status_code for i in ids] == [200, 200, 200, 409]
    with Session() as db:
        refusee = db.get(Livraison, ids[3])
        assert (refusee.statut, refusee.agent_id) == ("en_attente", None)

    # Une livraison terminée libère une place.
    assert client.post(f"/livraisons/{ids[0]}/livrer", headers=headers).status_code == 200
    assert _prendre(client, ids[3], headers).status_code == 200


def test_plafond_enregistre_par_le_manager(service):
    client, Session = service
    with Session() as db:
        headers = auth_headers(create_user(db, "agent"))
        db.add(Parametre(cle="max_livraisons_en_cours", valeur="1.0"))
        db.commit()
        ids = [create_livraison(db).id for _ in range(2)]

    assert _prendre(client, ids[0], headers).status_code == 200
    refus = _prendre(client, ids[1], headers)
    assert refus.status_code == 409
    assert "maximum 1" in refus.json()["detail"]


def test_seule_une_livraison_en_attente_peut_etre_prise(service):
    client, Session = service
    with Session() as db:
        agent = create_user(db, "agent")
        headers = auth_headers(agent)
        livree_id = create_livraison(db, agent_id=agent.id, statut="livree").id
        en_cours_id = create_livraison(db, agent_id=agent.id, statut="en_cours").id

    assert _prendre(client, livree_id, headers).status_code == 409
    assert _prendre(client, en_cours_id, headers).status_code == 409
    assert _prendre(client, 999_999, headers).status_code == 404
    with Session() as db:
        assert db.get(Livraison, livree_id).statut == "livree"


def test_disponibles_triees_par_proximite_du_depot(service):
    client, Session = service
    with Session() as db:
        headers = auth_headers(create_user(db, "agent"))
        loin = create_depot(db, latitude=6.2346, longitude=1.2061)
        proche = create_depot(db, latitude=6.1319, longitude=1.2228)
        sans_depot_id = create_livraison(db).id
        loin_id = create_livraison(db, point_depot_id=loin.id).id
        # Client à 0,045° (≈ 5 km) au nord du dépôt.
        proche_id = create_livraison(
            db, point_depot_id=proche.id, latitude=6.1769, longitude=1.2228
        ).id

    url = "/livraisons/disponibles"
    sans_position = client.get(url, headers=headers).json()
    assert [ligne["id"] for ligne in sans_position] == [sans_depot_id, loin_id, proche_id]
    assert all(ligne["distance_agent_depot_km"] is None for ligne in sans_position)

    triees = client.get(f"{url}?latitude=6.1319&longitude=1.2228", headers=headers).json()
    assert [ligne["id"] for ligne in triees] == [proche_id, loin_id, sans_depot_id]
    assert triees[0]["distance_agent_depot_km"] == 0
    assert triees[0]["distance_depot_client_km"] == pytest.approx(5, abs=0.05)
    assert triees[1]["distance_agent_depot_km"] == pytest.approx(11.6, abs=0.2)

    assert client.get(f"{url}?latitude=6.13", headers=headers).status_code == 400
