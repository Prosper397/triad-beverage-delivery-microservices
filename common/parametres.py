"""Paramètres métier édités par le gestionnaire et partagés par les services.

Les valeurs sont stockées dans la table ``parametre`` pour être modifiables
sans redéploiement. Les variables d'environnement servent de valeurs par défaut
lorsque la table est vide.
"""
import os

from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import Parametre

DISTANCE_MAX_KM_KEY = "distance_max_km"
OBJECTIF_LIVRAISONS_JOUR_KEY = "objectif_livraisons_jour"

# Valeurs par défaut : environnements existants et tests continuent de marcher
# tant que le gestionnaire n'a rien enregistré en base.
DEFAULTS: dict[str, float] = {
    DISTANCE_MAX_KM_KEY: float(os.getenv("DISTANCE_MAX_KM", "1")),
    OBJECTIF_LIVRAISONS_JOUR_KEY: float(os.getenv("OBJECTIF_LIVRAISONS_JOUR", "12")),
}


def lire_parametres(db: Session) -> dict[str, float]:
    """Retourne les paramètres effectifs (base de données, sinon env)."""
    valeurs = dict(DEFAULTS)
    for parametre in db.scalars(
        select(Parametre).where(Parametre.cle.in_(DEFAULTS))
    ).all():
        try:
            valeurs[parametre.cle] = float(parametre.valeur)
        except (TypeError, ValueError):
            continue
    return valeurs


def enregistrer_parametres(db: Session, valeurs: dict[str, float]) -> dict[str, float]:
    """Crée ou met à jour les paramètres connus, puis renvoie les valeurs effectives."""
    for cle, valeur in valeurs.items():
        if cle not in DEFAULTS:
            continue
        parametre = db.get(Parametre, cle)
        if parametre is None:
            db.add(Parametre(cle=cle, valeur=str(valeur)))
        else:
            parametre.valeur = str(valeur)
    db.commit()
    return lire_parametres(db)


def distance_max_km(db: Session) -> float:
    return lire_parametres(db)[DISTANCE_MAX_KM_KEY]


def objectif_livraisons_jour(db: Session) -> int:
    return int(lire_parametres(db)[OBJECTIF_LIVRAISONS_JOUR_KEY])
