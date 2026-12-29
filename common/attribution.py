"""Attribution d'une livraison en attente à un agent, sans double prise possible."""
from fastapi import HTTPException
from sqlalchemy import func, or_, select, update
from sqlalchemy.orm import Session

from .models import Livraison, Utilisateur


def compter_en_cours(db: Session, agent_id: int) -> int:
    return int(
        db.scalar(
            select(func.count(Livraison.id)).where(
                Livraison.agent_id == agent_id, Livraison.statut == "en_cours"
            )
        )
        or 0
    )


def attribuer_livraison(
    db: Session, livraison_id: int, agent_id: int, plafond: int | None = None
) -> tuple[Livraison, int]:
    """Passe la livraison en cours pour l'agent et valide la transaction.

    Renvoie la livraison et le nombre de livraisons en cours de l'agent, elle
    comprise. Avec ``plafond``, un agent déjà au maximum est refusé (409).
    """
    livraison = db.get(Livraison, livraison_id)
    if not livraison:
        raise HTTPException(status_code=404, detail="Livraison introuvable")

    # Verrou sur l'agent : deux demandes simultanées ne dépassent pas le plafond.
    db.execute(select(Utilisateur.id).where(Utilisateur.id == agent_id).with_for_update())
    en_cours = compter_en_cours(db, agent_id)

    # Condition et écriture en une seule requête : un seul agent peut gagner.
    prise = db.execute(
        update(Livraison)
        .where(
            Livraison.id == livraison_id,
            Livraison.statut == "en_attente",
            or_(Livraison.agent_id.is_(None), Livraison.agent_id == agent_id),
        )
        .values(agent_id=agent_id, statut="en_cours")
        .execution_options(synchronize_session=False)
    )
    if prise.rowcount != 1:
        db.rollback()
        db.refresh(livraison)
        if livraison.statut == "livree":
            detail = "Livraison déjà terminée"
        elif livraison.statut == "annulee":
            detail = "Livraison annulée"
        elif livraison.agent_id == agent_id:
            detail = "Livraison déjà dans la tournée"
        else:
            detail = "Livraison déjà prise"
        raise HTTPException(status_code=409, detail=detail)
    if plafond is not None and en_cours >= plafond:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail=f"Plafond atteint : {en_cours} livraisons en cours (maximum {plafond})",
        )
    db.commit()
    db.refresh(livraison)
    return livraison, en_cours + 1
