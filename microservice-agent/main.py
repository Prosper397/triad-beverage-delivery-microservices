from datetime import datetime, timedelta, timezone
from decimal import Decimal

from fastapi import Depends, FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy import and_, func, or_, select, text, update
from sqlalchemy.orm import Session

from common.attribution import attribuer_livraison
from common.database import get_db
from common.geocoding import register_geocoding_routes
from common.haversine import distance_km
from common.internal_client import publish_event
from common.models import LigneLivraison, Livraison, PointDepot, Produit, Utilisateur
from common.parametres import distance_max_km, max_livraisons_en_cours, objectif_livraisons_jour
from common.security import (
    create_access_token,
    decode_token,
    generate_totp_secret,
    get_current_user,
    hash_password,
    require_role,
    verify_password,
    verify_totp,
)
from common.stock import quantites_par_produit, reserver_stock, stocks_du_depot

app = FastAPI(title="microservice-agent")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_geocoding_routes(app)

# -------- Schemas --------
class RegisterRequest(BaseModel):
    nom: str
    telephone: str
    mot_de_passe: str


class LoginRequest(BaseModel):
    telephone: str
    mot_de_passe: str


class TwoFARequest(BaseModel):
    temp_token: str
    code: str


class TwoFASetupVerify(BaseModel):
    code: str


class LigneVente(BaseModel):
    produit_id: int
    quantite: int


class SaisieVenteRequest(BaseModel):
    client_telephone: str
    point_depot_id: int | None = None
    latitude: float | None = None
    longitude: float | None = None
    montant_percu: float = 0
    lignes: list[LigneVente] = []


# -------- Health --------
@app.get("/health")
def health():
    return {"status": "ok", "service": "agent"}


@app.get("/health/db")
def health_db(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"database": "ok"}


# -------- Auth --------
@app.post("/auth/register", status_code=201)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    existing = db.scalar(select(Utilisateur).where(Utilisateur.telephone == payload.telephone))
    if existing:
        raise HTTPException(status_code=400, detail="Téléphone déjà utilisé")
    user = Utilisateur(
        nom=payload.nom,
        telephone=payload.telephone,
        mot_de_passe_hash=hash_password(payload.mot_de_passe),
        role="agent",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"id": user.id, "nom": user.nom, "telephone": user.telephone, "role": user.role}


@app.post("/auth/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.scalar(select(Utilisateur).where(Utilisateur.telephone == payload.telephone))
    if not user or not verify_password(payload.mot_de_passe, user.mot_de_passe_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Identifiants invalides")
    if user.role != "agent":
        raise HTTPException(status_code=403, detail="Compte non agent")
    if user.deux_fa_actif and user.totp_secret:
        temp_token = create_access_token(user, extra={"pending_2fa": True})
        return {"requires_2fa": True, "temp_token": temp_token}
    token = create_access_token(user)
    return {"access_token": token, "token_type": "bearer", "role": user.role, "user_id": user.id}


@app.post("/auth/2fa/verify")
def verify_2fa(payload: TwoFARequest, db: Session = Depends(get_db)):
    data = decode_token(payload.temp_token)
    if not data.get("pending_2fa"):
        raise HTTPException(status_code=400, detail="Jeton 2FA invalide")
    user = db.get(Utilisateur, int(data["sub"]))
    if not user or not user.totp_secret or not verify_totp(user.totp_secret, payload.code):
        raise HTTPException(status_code=401, detail="Code 2FA invalide")
    token = create_access_token(user)
    return {"access_token": token, "token_type": "bearer", "role": user.role, "user_id": user.id}


@app.post("/auth/2fa/setup")
def setup_2fa(user: Utilisateur = Depends(require_role("agent")), db: Session = Depends(get_db)):
    if not user.totp_secret:
        user.totp_secret = generate_totp_secret()
    user.deux_fa_actif = False
    db.commit()
    uri = f"otpauth://totp/Triad:{user.telephone}?secret={user.totp_secret}&issuer=Triad"
    return {"secret": user.totp_secret, "otpauth_uri": uri}


@app.post("/auth/2fa/enable")
def enable_2fa(payload: TwoFASetupVerify, user: Utilisateur = Depends(require_role("agent")), db: Session = Depends(get_db)):
    if not user.totp_secret or not verify_totp(user.totp_secret, payload.code):
        raise HTTPException(status_code=400, detail="Code invalide")
    user.deux_fa_actif = True
    db.commit()
    return {"deux_fa_actif": True}


# -------- Profil --------
@app.get("/me")
def mon_profil(user: Utilisateur = Depends(require_role("agent"))):
    return {
        "id": user.id,
        "nom": user.nom,
        "telephone": user.telephone,
        "role": user.role,
        "deux_fa_actif": bool(user.deux_fa_actif),
    }


# -------- Objectifs du jour --------
@app.get("/objectifs")
def objectifs_du_jour(user: Utilisateur = Depends(require_role("agent")), db: Session = Depends(get_db)):
    aujourd_hui = datetime.now(timezone.utc).date()
    debut = datetime(aujourd_hui.year, aujourd_hui.month, aujourd_hui.day, tzinfo=timezone.utc)
    fin = debut + timedelta(days=1)

    livrees = db.scalar(
        select(func.count(Livraison.id)).where(
            Livraison.agent_id == user.id,
            Livraison.statut == "livree",
            Livraison.date_heure >= debut,
            Livraison.date_heure < fin,
        )
    )
    ca = db.scalar(
        select(func.coalesce(func.sum(Livraison.montant_percu), 0)).where(
            Livraison.agent_id == user.id,
            Livraison.statut == "livree",
            Livraison.date_heure >= debut,
            Livraison.date_heure < fin,
        )
    )
    en_cours = db.scalar(
        select(func.count(Livraison.id)).where(
            Livraison.agent_id == user.id, Livraison.statut == "en_cours"
        )
    )
    faites = int(livrees or 0)
    objectif = objectif_livraisons_jour(db)
    if objectif <= 0:
        pourcentage = 0
    else:
        pourcentage = min(100, round(faites / objectif * 100))

    return {
        "date": aujourd_hui.isoformat(),
        "ventes_jour": faites,
        "chiffre_affaires_jour": float(ca or 0),
        "livraisons_faites_jour": faites,
        "livraisons_en_cours": int(en_cours or 0),
        "max_livraisons_en_cours": max_livraisons_en_cours(db),
        "objectif_livraisons": objectif,
        "pourcentage_objectif": pourcentage,
    }


# -------- Tournée / Livraisons --------
@app.get("/tournee")
def ma_tournee(user: Utilisateur = Depends(require_role("agent")), db: Session = Depends(get_db)):
    aujourd_hui = datetime.now(timezone.utc).date()
    debut = datetime(aujourd_hui.year, aujourd_hui.month, aujourd_hui.day, tzinfo=timezone.utc)
    fin = debut + timedelta(days=1)
    # date_heure est la date de commande : une livraison en cours reste visible
    # même si la commande date d'un autre jour, sinon elle ne pourrait plus être terminée.
    livraisons = db.scalars(
        select(Livraison)
        .where(
            Livraison.agent_id == user.id,
            or_(
                Livraison.statut == "en_cours",
                and_(
                    Livraison.statut == "en_attente",
                    Livraison.date_heure >= debut,
                    Livraison.date_heure < fin,
                ),
            ),
        )
        .order_by(Livraison.date_heure.desc())
    ).all()
    return [_serialize_livraison(v, db) for v in livraisons]


@app.get("/livraisons/disponibles")
def livraisons_disponibles(
    latitude: float | None = Query(default=None, ge=-90, le=90),
    longitude: float | None = Query(default=None, ge=-180, le=180),
    user: Utilisateur = Depends(require_role("agent")),
    db: Session = Depends(get_db),
):
    """Commandes à prendre, du dépôt le plus proche au plus lointain si la position est connue."""
    if (latitude is None) != (longitude is None):
        raise HTTPException(status_code=400, detail="Latitude et longitude doivent être fournies ensemble")
    livraisons = db.scalars(
        select(Livraison).where(Livraison.statut == "en_attente", Livraison.agent_id.is_(None))
        .order_by(Livraison.date_heure.asc())
    ).all()
    lignes = [_serialize_livraison(v, db) for v in livraisons]
    if latitude is None or longitude is None:
        return lignes
    for ligne in lignes:
        ligne["distance_agent_depot_km"] = _distance_ou_none(
            latitude, longitude, ligne["depot_latitude"], ligne["depot_longitude"]
        )
    # Tri stable : à distance égale, la commande la plus ancienne reste devant.
    lignes.sort(
        key=lambda ligne: (
            ligne["distance_agent_depot_km"] is None,
            ligne["distance_agent_depot_km"] or 0,
        )
    )
    return lignes


@app.get("/livraisons/terminees")
def livraisons_terminees(user: Utilisateur = Depends(require_role("agent")), db: Session = Depends(get_db)):
    """Dernières commandes clients livrées par l'agent (hors ventes directes)."""
    livraisons = db.scalars(
        select(Livraison)
        .where(
            Livraison.agent_id == user.id,
            Livraison.statut == "livree",
            Livraison.client_id.is_not(None),
        )
        .order_by(Livraison.date_heure.desc())
        .limit(10)
    ).all()
    return [_serialize_livraison(v, db) for v in livraisons]


@app.post("/livraisons/{livraison_id}/prendre")
async def prendre_livraison(livraison_id: int, user: Utilisateur = Depends(require_role("agent")), db: Session = Depends(get_db)):
    livraison, _ = attribuer_livraison(
        db, livraison_id, user.id, plafond=max_livraisons_en_cours(db)
    )

    await publish_event(
        {
            "type": "livraison_statut",
            "livraison_id": livraison.id,
            "message": f"Livraison #{livraison.id} prise en charge",
            "data": {"statut": "en_cours", "agent_id": user.id},
        }
    )
    return _serialize_livraison(livraison, db)


@app.post("/livraisons/{livraison_id}/livrer")
async def livrer(livraison_id: int, latitude: float | None = None, longitude: float | None = None,
           user: Utilisateur = Depends(require_role("agent")), db: Session = Depends(get_db)):
    livraison = db.get(Livraison, livraison_id)
    if not livraison or livraison.agent_id != user.id:
        raise HTTPException(status_code=404, detail="Livraison introuvable")
    if (latitude is None) != (longitude is None):
        raise HTTPException(status_code=400, detail="Latitude et longitude doivent être fournies ensemble")
    if latitude is not None and longitude is not None:
        # La commande est remise chez le client ; à défaut de position, au dépôt.
        cible, lieu = None, "client"
        if livraison.latitude is not None and livraison.longitude is not None:
            cible = (livraison.latitude, livraison.longitude)
        elif livraison.point_depot_id:
            depot = db.get(PointDepot, livraison.point_depot_id)
            if depot:
                cible, lieu = (depot.latitude, depot.longitude), "dépôt"
        if cible:
            dist = distance_km(latitude, longitude, *cible)
            limite = distance_max_km(db)
            if dist > limite:
                raise HTTPException(
                    status_code=400,
                    detail=f"Position trop éloignée du {lieu} ({dist:.2f} km > {limite:g} km)",
                )
    # Une livraison annulée entre-temps a déjà rendu son stock : elle ne peut plus être livrée.
    valeurs = {"statut": "livree"}
    if latitude is not None:
        valeurs |= {"latitude": latitude, "longitude": longitude}
    confirmee = db.execute(
        update(Livraison)
        .where(Livraison.id == livraison_id, Livraison.statut == "en_cours")
        .values(**valeurs)
        .execution_options(synchronize_session=False)
    )
    if confirmee.rowcount != 1:
        db.rollback()
        db.refresh(livraison)
        annulee = livraison.statut == "annulee"
        raise HTTPException(
            status_code=409,
            detail="Livraison annulée" if annulee else "Cette livraison n'est pas en cours",
        )
    db.commit()
    db.refresh(livraison)

    await publish_event(
        {
            "type": "livraison_statut",
            "livraison_id": livraison.id,
            "message": f"Livraison #{livraison.id} terminée",
            "data": {"statut": "livree", "agent_id": user.id},
        }
    )
    return _serialize_livraison(livraison, db)


# -------- Saisie de vente avec GPS --------
@app.post("/ventes", status_code=201)
async def saisir_vente(payload: SaisieVenteRequest, user: Utilisateur = Depends(require_role("agent")), db: Session = Depends(get_db)):
    if payload.point_depot_id is not None and not db.get(PointDepot, payload.point_depot_id):
        raise HTTPException(status_code=400, detail="Point de dépôt introuvable")

    lignes_data = []
    total = Decimal("0")
    for l in payload.lignes:
        produit = db.get(Produit, l.produit_id)
        if not produit:
            raise HTTPException(status_code=400, detail=f"Produit {l.produit_id} introuvable")
        if l.quantite <= 0:
            raise HTTPException(status_code=400, detail="Quantité invalide")
        prix_u = Decimal(str(produit.prix))
        total += prix_u * l.quantite
        lignes_data.append((produit.id, l.quantite, prix_u))
    # Sans dépôt, la marchandise vient de l'agent : le stock des dépôts ne bouge pas.
    if payload.point_depot_id is not None:
        reserver_stock(db, payload.point_depot_id, quantites_par_produit(payload.lignes))

    montant = Decimal(str(payload.montant_percu)) if payload.montant_percu else total
    livraison = Livraison(
        agent_id=user.id,
        client_telephone=payload.client_telephone,
        point_depot_id=payload.point_depot_id,
        statut="livree",
        latitude=payload.latitude,
        longitude=payload.longitude,
        montant_percu=montant,
        date_heure=datetime.now(timezone.utc),
    )
    db.add(livraison)
    db.flush()
    for produit_id, quantite, prix_u in lignes_data:
        db.add(LigneLivraison(livraison_id=livraison.id, produit_id=produit_id, quantite=quantite, prix_unitaire=prix_u))
    db.commit()
    db.refresh(livraison)

    await publish_event(
        {
            "type": "vente_creee",
            "livraison_id": livraison.id,
            "message": f"Vente #{livraison.id} enregistrée",
            "data": {"montant_percu": float(montant), "agent_id": user.id},
        }
    )
    return _serialize_livraison(livraison, db)


@app.get("/mes-ventes")
def mes_ventes(user: Utilisateur = Depends(require_role("agent")), db: Session = Depends(get_db)):
    # Une vente saisie par l'agent n'a pas de client_id, contrairement à une commande client.
    ventes = db.scalars(
        select(Livraison)
        .where(Livraison.agent_id == user.id, Livraison.client_id.is_(None))
        .order_by(Livraison.date_heure.desc())
        .limit(100)
    ).all()
    return [_serialize_livraison(v, db) for v in ventes]


@app.get("/produits")
def list_produits(user: Utilisateur = Depends(require_role("agent")), db: Session = Depends(get_db)):
    produits = db.scalars(select(Produit).order_by(Produit.nom)).all()
    return [{"id": p.id, "nom": p.nom, "type": p.type, "prix": float(p.prix)} for p in produits]


@app.get("/points-depot")
def list_points_depot(user: Utilisateur = Depends(require_role("agent")), db: Session = Depends(get_db)):
    depots = db.scalars(select(PointDepot).order_by(PointDepot.nom)).all()
    return [{"id": d.id, "nom": d.nom, "adresse": d.adresse, "latitude": d.latitude, "longitude": d.longitude} for d in depots]


@app.get("/points-depot/{depot_id}/stocks")
def stocks_depot(depot_id: int, user: Utilisateur = Depends(require_role("agent")), db: Session = Depends(get_db)):
    return stocks_du_depot(db, depot_id)


def _distance_ou_none(lat1, lon1, lat2, lon2) -> float | None:
    if None in (lat1, lon1, lat2, lon2):
        return None
    return round(distance_km(lat1, lon1, lat2, lon2), 3)


def _serialize_livraison(v: Livraison, db: Session) -> dict:
    depot = db.get(PointDepot, v.point_depot_id) if v.point_depot_id else None
    lignes = db.scalars(select(LigneLivraison).where(LigneLivraison.livraison_id == v.id)).all()
    return {
        "id": v.id,
        "statut": v.statut,
        "client_telephone": v.client_telephone,
        "point_depot": depot.nom if depot else None,
        "point_depot_id": v.point_depot_id,
        "depot_adresse": depot.adresse if depot else None,
        "depot_latitude": depot.latitude if depot else None,
        "depot_longitude": depot.longitude if depot else None,
        "latitude": v.latitude,
        "longitude": v.longitude,
        # Renseignée seulement pour les livraisons disponibles, avec la position de l'agent.
        "distance_agent_depot_km": None,
        "distance_depot_client_km": _distance_ou_none(
            depot.latitude if depot else None,
            depot.longitude if depot else None,
            v.latitude,
            v.longitude,
        ),
        "montant_percu": float(v.montant_percu or 0),
        "date_heure": v.date_heure.isoformat() if v.date_heure else None,
        "lignes": [
            {"produit_id": l.produit_id, "quantite": l.quantite, "prix_unitaire": float(l.prix_unitaire)}
            for l in lignes
        ],
    }
