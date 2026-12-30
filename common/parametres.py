"""Paramètres métier édités par le gestionnaire et partagés par les services.

Les valeurs sont stockées dans la table ``parametre`` pour être modifiables
sans redéploiement. Les variables d'environnement servent de valeurs par défaut
lorsque la table est vide.
"""
import os

from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import Parametre

# Rayon autour du client dans lequel l'agent peut confirmer une livraison.
DISTANCE_MAX_KM_KEY = "distance_max_km"
# Rayon autour du dépôt dans lequel un client peut se faire livrer.
ZONE_LIVRAISON_KM_KEY = "zone_livraison_km"
OBJECTIF_LIVRAISONS_JOUR_KEY = "objectif_livraisons_jour"
# Nombre de livraisons qu'un agent peut avoir en cours en même temps.
MAX_LIVRAISONS_EN_COURS_KEY = "max_livraisons_en_cours"

# Valeurs par défaut : environnements existants et tests continuent de marcher
# tant que le gestionnaire n'a rien enregistré en base.
DEFAULTS: dict[str, float] = {
    DISTANCE_MAX_KM_KEY: float(os.getenv("DISTANCE_MAX_KM", "1")),
    ZONE_LIVRAISON_KM_KEY: float(os.getenv("ZONE_LIVRAISON_KM", "10")),
    OBJECTIF_LIVRAISONS_JOUR_KEY: float(os.getenv("OBJECTIF_LIVRAISONS_JOUR", "12")),
    MAX_LIVRAISONS_EN_COURS_KEY: float(os.getenv("MAX_LIVRAISONS_EN_COURS", "3")),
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


def zone_livraison_km(db: Session) -> float:
    return lire_parametres(db)[ZONE_LIVRAISON_KM_KEY]


def objectif_livraisons_jour(db: Session) -> int:
    return int(lire_parametres(db)[OBJECTIF_LIVRAISONS_JOUR_KEY])


def max_livraisons_en_cours(db: Session) -> int:
    return int(lire_parametres(db)[MAX_LIVRAISONS_EN_COURS_KEY])
