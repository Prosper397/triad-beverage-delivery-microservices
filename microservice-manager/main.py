from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Any, Literal
from urllib.parse import urlparse

from fastapi import Depends, FastAPI, HTTPException, WebSocket, WebSocketDisconnect, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator, model_validator
from sqlalchemy import and_, func, select, text, true
from sqlalchemy.orm import Session

from common.attribution import attribuer_livraison
from common.database import get_db
from common.geocoding import register_geocoding_routes
from common.internal import verify_internal_request
from common.models import (
    LigneLivraison,
    Livraison,
    PointDepot,
    Produit,
    StockDepot,
    Utilisateur,
)
from common.parametres import (
    DISTANCE_MAX_KM_KEY,
    MAX_LIVRAISONS_EN_COURS_KEY,
    OBJECTIF_LIVRAISONS_JOUR_KEY,
    ZONE_LIVRAISON_KM_KEY,
    enregistrer_parametres,
    lire_parametres,
    max_livraisons_en_cours,
)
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
from common.stock import annuler_livraison, ligne_verrouillee

app = FastAPI(title="microservice-manager")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_geocoding_routes(app)


class DashboardWSManager:
    def __init__(self):
        self.active: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active:
            self.active.remove(websocket)

    async def broadcast(self, message: dict):
        stale = []
        for ws in self.active:
            try:
                await ws.send_json(message)
            except Exception:
                stale.append(ws)
        for ws in stale:
            self.disconnect(ws)


ws_manager = DashboardWSManager()


# -------- Schemas --------
class LoginRequest(BaseModel):
    telephone: str
    mot_de_passe: str


class TwoFARequest(BaseModel):
    temp_token: str
    code: str


class TwoFASetupVerify(BaseModel):
    code: str


class ProduitPayload(BaseModel):
    nom: str = Field(min_length=1, max_length=120)
    type: str = Field(min_length=1, max_length=60)
    prix: float = Field(ge=0, le=1_000_000)
    image_url: str | None = Field(default=None, max_length=500)

    @field_validator("nom", "type")
    @classmethod
    def _not_blank(cls, valeur: str) -> str:
        valeur = valeur.strip()
        if not valeur:
            raise ValueError("Le champ ne peut pas être vide.")
        return valeur

    @field_validator("image_url")
    @classmethod
    def _valider_image_url(cls, valeur: str | None) -> str | None:
        if valeur is None:
            return None
        valeur = valeur.strip()
        if not valeur:
            return None
        if len(valeur) > 500:
            raise ValueError("L'URL de l'image ne peut pas dépasser 500 caractères.")
        minuscule = valeur.lower()
        if minuscule.startswith(("javascript:", "data:", "vbscript:")):
            raise ValueError("Ce schéma d'URL n'est pas autorisé.")
        if valeur.startswith("/images/produits/"):
            if ".." in valeur:
                raise ValueError("Le chemin de l'image ne doit pas contenir '..'.")
            return valeur
        analyse = urlparse(valeur)
        if analyse.scheme == "https" and analyse.netloc:
            return valeur
        raise ValueError(
            "L'image doit être un chemin /images/produits/... ou une URL https."
        )


class DepotPayload(BaseModel):
    nom: str = Field(min_length=1, max_length=120)
    adresse: str | None = Field(default=None, max_length=255)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)

    @field_validator("nom")
    @classmethod
    def _nom_not_blank(cls, valeur: str) -> str:
        valeur = valeur.strip()
        if not valeur:
            raise ValueError("Le nom du dépôt ne peut pas être vide.")
        return valeur

    @field_validator("adresse")
    @classmethod
    def _clean_adresse(cls, valeur: str | None) -> str | None:
        if valeur is None:
            return None
        valeur = valeur.strip()
        return valeur or None


class ParametresPayload(BaseModel):
    distance_max_km: float = Field(gt=0, le=1000)
    objectif_livraisons_jour: int = Field(gt=0, le=1000)
    # Absents : les valeurs enregistrées sont conservées.
    zone_livraison_km: float | None = Field(default=None, gt=0, le=1000)
    max_livraisons_en_cours: int | None = Field(default=None, gt=0, le=100)


class AssignationPayload(BaseModel):
    agent_id: int


class StockPayload(BaseModel):
    """Correction après inventaire ; un champ absent garde sa valeur."""

    quantite: int | None = Field(default=None, ge=0, le=1_000_000)
    seuil_alerte: int | None = Field(default=None, ge=0, le=1_000_000)

    @model_validator(mode="after")
    def _au_moins_un_champ(self):
        if self.quantite is None and self.seuil_alerte is None:
            raise ValueError("Indiquez une quantité ou un seuil d'alerte.")
        return self


class ReapprovisionnementPayload(BaseModel):
    quantite: int = Field(gt=0, le=10_000)


class InternalEvent(BaseModel):
    """Trame émise par le service client ou agent via le canal signé."""

    type: Literal["commande_creee", "vente_creee", "livraison_statut"]
    livraison_id: int
    message: str | None = None
    data: dict[str, Any] = {}


# -------- Health --------
@app.get("/health")
def health():
    return {"status": "ok", "service": "manager"}


@app.get("/health/db")
def health_db(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"database": "ok"}


# -------- Auth --------
@app.post("/auth/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.scalar(select(Utilisateur).where(Utilisateur.telephone == payload.telephone))
    if not user or not verify_password(payload.mot_de_passe, user.mot_de_passe_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Identifiants invalides")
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
    if not user or not user.totp_secret:
        raise HTTPException(status_code=400, detail="2FA non configurée")
    if not verify_totp(user.totp_secret, payload.code):
        raise HTTPException(status_code=401, detail="Code 2FA invalide")
    token = create_access_token(user)
    return {"access_token": token, "token_type": "bearer", "role": user.role, "user_id": user.id}


@app.post("/auth/2fa/setup")
def setup_2fa(user: Utilisateur = Depends(get_current_user), db: Session = Depends(get_db)):
    if not user.totp_secret:
        user.totp_secret = generate_totp_secret()
    user.deux_fa_actif = False
    db.commit()
    uri = f"otpauth://totp/Triad:{user.telephone}?secret={user.totp_secret}&issuer=Triad"
    return {"secret": user.totp_secret, "otpauth_uri": uri}


@app.post("/auth/2fa/enable")
def enable_2fa(payload: TwoFASetupVerify, user: Utilisateur = Depends(get_current_user), db: Session = Depends(get_db)):
    if not user.totp_secret or not verify_totp(user.totp_secret, payload.code):
        raise HTTPException(status_code=400, detail="Code invalide")
    user.deux_fa_actif = True
    db.commit()
    return {"deux_fa_actif": True}


# -------- Profil --------
@app.get("/me")
def mon_profil(user: Utilisateur = Depends(get_current_user)):
    return {
        "id": user.id,
        "nom": user.nom,
        "telephone": user.telephone,
        "role": user.role,
        "deux_fa_actif": bool(user.deux_fa_actif),
    }


# -------- Listes de gestion --------
def _iso(value) -> str | None:
    if value is None:
        return None
    return value.isoformat() if hasattr(value, "isoformat") else str(value)


def _produit_out(produit: Produit) -> dict:
    return {
        "id": produit.id,
        "nom": produit.nom,
        "type": produit.type,
        "prix": float(produit.prix),
        "image_url": produit.image_url,
    }


def _depot_out(depot: PointDepot) -> dict:
    return {
        "id": depot.id,
        "nom": depot.nom,
        "adresse": depot.adresse,
        "latitude": depot.latitude,
        "longitude": depot.longitude,
    }


def _parametres_out(db: Session) -> dict:
    valeurs = lire_parametres(db)
    return {
        DISTANCE_MAX_KM_KEY: valeurs[DISTANCE_MAX_KM_KEY],
        ZONE_LIVRAISON_KM_KEY: valeurs[ZONE_LIVRAISON_KM_KEY],
        OBJECTIF_LIVRAISONS_JOUR_KEY: int(valeurs[OBJECTIF_LIVRAISONS_JOUR_KEY]),
        MAX_LIVRAISONS_EN_COURS_KEY: int(valeurs[MAX_LIVRAISONS_EN_COURS_KEY]),
    }


@app.get("/clients")
def list_clients(user: Utilisateur = Depends(require_role("manager")), db: Session = Depends(get_db)):
    clients = db.scalars(
        select(Utilisateur).where(Utilisateur.role == "client").order_by(Utilisateur.nom)
    ).all()
    out = []
    for c in clients:
        nb_commandes = db.scalar(
            select(func.count(Livraison.id)).where(
                Livraison.client_id == c.id, Livraison.statut != "annulee"
            )
        )
        chiffre_affaires = db.scalar(
            select(func.coalesce(func.sum(Livraison.montant_percu), 0)).where(
                Livraison.client_id == c.id, Livraison.statut == "livree"
            )
        )
        derniere = db.scalar(
            select(func.max(Livraison.date_heure)).where(
                Livraison.client_id == c.id, Livraison.statut != "annulee"
            )
        )
        out.append(
            {
                "id": c.id,
                "nom": c.nom,
                "telephone": c.telephone,
                "cree_le": _iso(c.cree_le),
                "nb_commandes": int(nb_commandes or 0),
                "chiffre_affaires": float(chiffre_affaires or 0),
                "derniere_commande": _iso(derniere),
            }
        )
    return out


@app.get("/produits")
def list_produits(user: Utilisateur = Depends(require_role("manager")), db: Session = Depends(get_db)):
    produits = db.scalars(select(Produit).order_by(Produit.nom)).all()
    return [_produit_out(p) for p in produits]


@app.post("/produits", status_code=201)
def creer_produit(
    payload: ProduitPayload,
    user: Utilisateur = Depends(require_role("manager")),
    db: Session = Depends(get_db),
):
    produit = Produit(
        nom=payload.nom,
        type=payload.type,
        prix=Decimal(str(payload.prix)),
        image_url=payload.image_url,
    )
    db.add(produit)
    db.commit()
    db.refresh(produit)
    return _produit_out(produit)


@app.put("/produits/{produit_id}")
def modifier_produit(
    produit_id: int,
    payload: ProduitPayload,
    user: Utilisateur = Depends(require_role("manager")),
    db: Session = Depends(get_db),
):
    produit = db.get(Produit, produit_id)
    if produit is None:
        raise HTTPException(status_code=404, detail="Produit introuvable")
    produit.nom = payload.nom
    produit.type = payload.type
    produit.prix = Decimal(str(payload.prix))
    produit.image_url = payload.image_url
    db.commit()
    db.refresh(produit)
    return _produit_out(produit)


@app.delete("/produits/{produit_id}", status_code=204)
def supprimer_produit(
    produit_id: int,
    user: Utilisateur = Depends(require_role("manager")),
    db: Session = Depends(get_db),
):
    produit = db.get(Produit, produit_id)
    if produit is None:
        raise HTTPException(status_code=404, detail="Produit introuvable")
    utilisations = db.scalar(
        select(func.count(LigneLivraison.id)).where(
            LigneLivraison.produit_id == produit_id
        )
    )
    if utilisations:
        raise HTTPException(
            status_code=409,
            detail="Produit utilisé dans des livraisons : suppression impossible.",
        )
    db.delete(produit)
    db.commit()
    return None


@app.get("/points-depot")
def list_points_depot(user: Utilisateur = Depends(require_role("manager")), db: Session = Depends(get_db)):
    depots = db.scalars(select(PointDepot).order_by(PointDepot.nom)).all()
    return [_depot_out(d) for d in depots]


@app.post("/points-depot", status_code=201)
def creer_point_depot(
    payload: DepotPayload,
    user: Utilisateur = Depends(require_role("manager")),
    db: Session = Depends(get_db),
):
    depot = PointDepot(
        nom=payload.nom,
        adresse=payload.adresse,
        latitude=payload.latitude,
        longitude=payload.longitude,
    )
    db.add(depot)
    db.commit()
    db.refresh(depot)
    return _depot_out(depot)


@app.put("/points-depot/{depot_id}")
def modifier_point_depot(
    depot_id: int,
    payload: DepotPayload,
    user: Utilisateur = Depends(require_role("manager")),
    db: Session = Depends(get_db),
):
    depot = db.get(PointDepot, depot_id)
    if depot is None:
        raise HTTPException(status_code=404, detail="Point de dépôt introuvable")
    depot.nom = payload.nom
    depot.adresse = payload.adresse
    depot.latitude = payload.latitude
    depot.longitude = payload.longitude
    db.commit()
    db.refresh(depot)
    return _depot_out(depot)


@app.delete("/points-depot/{depot_id}", status_code=204)
def supprimer_point_depot(
    depot_id: int,
    user: Utilisateur = Depends(require_role("manager")),
    db: Session = Depends(get_db),
):
    depot = db.get(PointDepot, depot_id)
    if depot is None:
        raise HTTPException(status_code=404, detail="Point de dépôt introuvable")
    utilisations = db.scalar(
        select(func.count(Livraison.id)).where(Livraison.point_depot_id == depot_id)
    )
    if utilisations:
        raise HTTPException(
            status_code=409,
            detail="Dépôt utilisé dans des livraisons : suppression impossible.",
        )
    db.delete(depot)
    db.commit()
    return None


# -------- Stocks par dépôt --------
SEUIL_ALERTE_DEFAUT = 5


def _stock_out(depot: PointDepot, produit: Produit, stock: StockDepot | None) -> dict:
    quantite = stock.quantite if stock else 0
    seuil = stock.seuil_alerte if stock else SEUIL_ALERTE_DEFAUT
    return {
        "point_depot_id": depot.id,
        "point_depot": depot.nom,
        "produit_id": produit.id,
        "produit": produit.nom,
        "type": produit.type,
        "image_url": produit.image_url,
        "quantite": quantite,
        "seuil_alerte": seuil,
        "niveau": "rupture" if quantite == 0 else "bas" if quantite <= seuil else "ok",
    }


def _depot_et_produit(db: Session, depot_id: int, produit_id: int) -> tuple[PointDepot, Produit]:
    depot, produit = db.get(PointDepot, depot_id), db.get(Produit, produit_id)
    if not depot:
        raise HTTPException(status_code=404, detail="Point de dépôt introuvable")
    if not produit:
        raise HTTPException(status_code=404, detail="Produit introuvable")
    return depot, produit


@app.get("/stocks")
def list_stocks(user: Utilisateur = Depends(require_role("manager")), db: Session = Depends(get_db)):
    """Tous les couples dépôt / produit, y compris ceux qui n'ont jamais été approvisionnés."""
    lignes = db.execute(
        select(PointDepot, Produit, StockDepot)
        .select_from(PointDepot)
        .join(Produit, true())
        .outerjoin(
            StockDepot,
            and_(
                StockDepot.point_depot_id == PointDepot.id,
                StockDepot.produit_id == Produit.id,
            ),
        )
        .order_by(PointDepot.nom, Produit.nom)
    )
    return [_stock_out(depot, produit, stock) for depot, produit, stock in lignes]


@app.put("/stocks/{depot_id}/{produit_id}")
def fixer_stock(
    depot_id: int,
    produit_id: int,
    payload: StockPayload,
    user: Utilisateur = Depends(require_role("manager")),
    db: Session = Depends(get_db),
):
    depot, produit = _depot_et_produit(db, depot_id, produit_id)
    stock = ligne_verrouillee(db, depot_id, produit_id)
    if payload.quantite is not None:
        stock.quantite = payload.quantite
    if payload.seuil_alerte is not None:
        stock.seuil_alerte = payload.seuil_alerte
    db.commit()
    return _stock_out(depot, produit, stock)


@app.post("/stocks/{depot_id}/{produit_id}/reapprovisionner")
def reapprovisionner(
    depot_id: int,
    produit_id: int,
    payload: ReapprovisionnementPayload,
    user: Utilisateur = Depends(require_role("manager")),
    db: Session = Depends(get_db),
):
    """Ajoute à la quantité actuelle : une commande passée au même moment n'est pas effacée."""
    depot, produit = _depot_et_produit(db, depot_id, produit_id)
    stock = ligne_verrouillee(db, depot_id, produit_id)
    stock.quantite += payload.quantite
    db.commit()
    return _stock_out(depot, produit, stock)


# -------- Paramètres métier --------
@app.get("/parametres")
def get_parametres(
    user: Utilisateur = Depends(require_role("manager")),
    db: Session = Depends(get_db),
):
    return _parametres_out(db)


@app.put("/parametres")
def update_parametres(
    payload: ParametresPayload,
    user: Utilisateur = Depends(require_role("manager")),
    db: Session = Depends(get_db),
):
    recus = payload.model_dump(exclude_none=True)
    enregistrer_parametres(db, {cle: float(valeur) for cle, valeur in recus.items()})
    return _parametres_out(db)


# -------- Dashboard / Gestion --------
@app.get("/dashboard/summary")
def dashboard_summary(user: Utilisateur = Depends(require_role("manager")), db: Session = Depends(get_db)):
    today = datetime.now(timezone.utc).date()
    start_day = datetime(today.year, today.month, today.day, tzinfo=timezone.utc)
    end_day = start_day + timedelta(days=1)
    start_7j = start_day - timedelta(days=6)
    start_previous_7j = start_7j - timedelta(days=7)

    def _ca(begin, end):
        return float(
            db.scalar(
                select(func.coalesce(func.sum(Livraison.montant_percu), 0)).where(
                    Livraison.statut == "livree",
                    Livraison.date_heure >= begin,
                    Livraison.date_heure < end,
                )
            )
            or 0
        )

    ca_jour = _ca(start_day, end_day)
    ca_7j = _ca(start_7j, end_day)
    ca_previous_7j = _ca(start_previous_7j, start_7j)

    livraisons_jour = db.scalar(
        select(func.count(Livraison.id)).where(
            Livraison.statut != "annulee",
            Livraison.date_heure >= start_day,
            Livraison.date_heure < end_day,
        )
    )
    livraisons_7j = db.scalar(
        select(func.count(Livraison.id)).where(
            Livraison.statut != "annulee",
            Livraison.date_heure >= start_7j,
            Livraison.date_heure < end_day,
        )
    )
    livraisons_en_cours = db.scalar(
        select(func.count(Livraison.id)).where(Livraison.statut == "en_cours")
    )
    nb_agents = db.scalar(select(func.count(Utilisateur.id)).where(Utilisateur.role == "agent"))
    nb_clients = db.scalar(select(func.count(Utilisateur.id)).where(Utilisateur.role == "client"))

    meilleur = db.execute(
        select(
            Utilisateur.id,
            Utilisateur.nom,
            func.count(Livraison.id).label("nb_livraisons"),
            func.coalesce(func.sum(Livraison.montant_percu), 0).label("chiffre_affaires"),
        )
        .join(Livraison, Livraison.agent_id == Utilisateur.id)
        .where(
            Livraison.statut == "livree",
            Livraison.date_heure >= start_7j,
            Livraison.date_heure < end_day,
        )
        .group_by(Utilisateur.id, Utilisateur.nom)
        .order_by(func.count(Livraison.id).desc(), func.sum(Livraison.montant_percu).desc())
        .limit(1)
    ).first()

    evolution = None
    if ca_previous_7j:
        evolution = round((ca_7j - ca_previous_7j) / ca_previous_7j * 100, 1)

    return {
        "chiffre_affaires_jour": ca_jour,
        "chiffre_affaires_7j": ca_7j,
        "evolution_7j_pct": evolution,
        "livraisons_jour": int(livraisons_jour or 0),
        "livraisons_7j": int(livraisons_7j or 0),
        "livraisons_en_cours": int(livraisons_en_cours or 0),
        "meilleur_agent": (
            {
                "id": meilleur.id,
                "nom": meilleur.nom,
                "livraisons": int(meilleur.nb_livraisons),
                "chiffre_affaires": float(meilleur.chiffre_affaires or 0),
            }
            if meilleur
            else None
        ),
        "nombre_agents": int(nb_agents or 0),
        "nombre_clients": int(nb_clients or 0),
    }


@app.get("/ventes")
def list_ventes(user: Utilisateur = Depends(require_role("manager")), db: Session = Depends(get_db)):
    ventes = db.scalars(select(Livraison).order_by(Livraison.date_heure.desc()).limit(200)).all()
    result = []
    for v in ventes:
        agent = db.get(Utilisateur, v.agent_id) if v.agent_id else None
        depot = db.get(PointDepot, v.point_depot_id) if v.point_depot_id else None
        quantite = db.scalar(
            select(func.coalesce(func.sum(LigneLivraison.quantite), 0)).where(
                LigneLivraison.livraison_id == v.id
            )
        )
        result.append(
            {
                "id": v.id,
                "date_heure": v.date_heure.isoformat() if v.date_heure else None,
                "statut": v.statut,
                "montant_percu": float(v.montant_percu or 0),
                "client_telephone": v.client_telephone,
                "agent": agent.nom if agent else None,
                "point_depot": depot.nom if depot else None,
                "adresse": depot.adresse if depot else None,
                "quantite": int(quantite or 0),
                "latitude": v.latitude,
                "longitude": v.longitude,
            }
        )
    return result


@app.post("/livraisons/{livraison_id}/assigner")
async def assigner_livraison(
    livraison_id: int,
    payload: AssignationPayload,
    user: Utilisateur = Depends(require_role("manager")),
    db: Session = Depends(get_db),
):
    """Confie une livraison en attente à un agent.

    Le plafond de l'agent n'est pas bloquant ici : le gestionnaire est averti
    mais garde la décision.
    """
    agent = db.get(Utilisateur, payload.agent_id)
    if not agent or agent.role != "agent":
        raise HTTPException(status_code=404, detail="Agent introuvable")
    livraison, en_cours = attribuer_livraison(db, livraison_id, agent.id)

    plafond = max_livraisons_en_cours(db)
    message = f"Livraison #{livraison.id} assignée à {agent.nom}"
    # Le dashboard est servi par ce service : diffusion directe, sans canal HTTP.
    await ws_manager.broadcast(
        {
            "type": "livraison_statut",
            "livraison_id": livraison.id,
            "message": message,
            "data": {"statut": livraison.statut, "agent_id": agent.id},
        }
    )
    return {
        "id": livraison.id,
        "statut": livraison.statut,
        "agent_id": agent.id,
        "message": message,
        "avertissement": (
            f"{agent.nom} a maintenant {en_cours} livraisons en cours (maximum conseillé : {plafond})."
            if en_cours > plafond
            else None
        ),
    }


@app.post("/livraisons/{livraison_id}/annuler")
async def annuler_livraison_en_cours(
    livraison_id: int,
    user: Utilisateur = Depends(require_role("manager")),
    db: Session = Depends(get_db),
):
    """Annule une livraison prise en charge ; le stock est rendu au dépôt."""
    livraison = annuler_livraison(
        db,
        livraison_id,
        statut_requis="en_cours",
        refus="Seule une livraison en cours peut être annulée",
    )
    message = f"Livraison #{livraison.id} annulée"
    await ws_manager.broadcast(
        {
            "type": "livraison_statut",
            "livraison_id": livraison.id,
            "message": message,
            "data": {"statut": "annulee", "agent_id": livraison.agent_id},
        }
    )
    return {"id": livraison.id, "statut": livraison.statut, "message": message}


@app.get("/agents")
def list_agents(user: Utilisateur = Depends(require_role("manager")), db: Session = Depends(get_db)):
    agents = db.scalars(select(Utilisateur).where(Utilisateur.role == "agent")).all()
    out = []
    for a in agents:
        ventes_count = db.scalar(
            select(func.count(Livraison.id)).where(
                Livraison.agent_id == a.id, Livraison.statut == "livree"
            )
        )
        en_cours = db.scalar(
            select(func.count(Livraison.id)).where(
                Livraison.agent_id == a.id, Livraison.statut == "en_cours"
            )
        )
        ca = db.scalar(
            select(func.coalesce(func.sum(Livraison.montant_percu), 0)).where(
                Livraison.agent_id == a.id, Livraison.statut == "livree"
            )
        )
        derniere = db.scalar(
            select(func.max(Livraison.date_heure)).where(
                Livraison.agent_id == a.id, Livraison.statut != "annulee"
            )
        )
        out.append(
            {
                "id": a.id,
                "nom": a.nom,
                "telephone": a.telephone,
                "ventes_livrees": int(ventes_count or 0),
                "livraisons_en_cours": int(en_cours or 0),
                "chiffre_affaires": float(ca or 0),
                "derniere_livraison": _iso(derniere),
            }
        )
    out.sort(key=lambda row: row["chiffre_affaires"], reverse=True)
    return out


@app.get("/points-depot/rentables")
def points_depot_rentables(user: Utilisateur = Depends(require_role("manager")), db: Session = Depends(get_db)):
    rows = db.execute(
        select(
            PointDepot.id,
            PointDepot.nom,
            PointDepot.adresse,
            func.coalesce(func.sum(Livraison.montant_percu), 0).label("chiffre_affaires"),
            func.count(Livraison.id).label("nb_livraisons"),
        )
        .join(Livraison, Livraison.point_depot_id == PointDepot.id)
        .where(Livraison.statut == "livree")
        .group_by(PointDepot.id, PointDepot.nom, PointDepot.adresse)
        .order_by(func.sum(Livraison.montant_percu).desc())
    ).all()
    return [
        {
            "id": r.id,
            "nom": r.nom,
            "adresse": r.adresse,
            "chiffre_affaires": float(r.chiffre_affaires or 0),
            "nb_livraisons": int(r.nb_livraisons or 0),
        }
        for r in rows
    ]


@app.get("/ventes/7jours")
def ventes_7_jours(user: Utilisateur = Depends(require_role("manager")), db: Session = Depends(get_db)):
    rows = db.execute(
        select(
            func.date(Livraison.date_heure).label("jour"),
            func.coalesce(func.sum(Livraison.montant_percu), 0).label("ca"),
        )
        .where(Livraison.statut == "livree", Livraison.date_heure >= func.now() - timedelta(days=7))
        .group_by(func.date(Livraison.date_heure))
        .order_by(func.date(Livraison.date_heure))
    ).all()
    return [{"jour": str(r.jour), "chiffre_affaires": float(r.ca or 0)} for r in rows]


@app.get("/repartition-boissons")
def repartition_boissons(user: Utilisateur = Depends(require_role("manager")), db: Session = Depends(get_db)):
    rows = db.execute(
        select(
            Produit.nom,
            func.coalesce(func.sum(LigneLivraison.quantite), 0).label("quantite"),
        )
        .join(LigneLivraison, LigneLivraison.produit_id == Produit.id)
        .join(Livraison, Livraison.id == LigneLivraison.livraison_id)
        .where(Livraison.statut == "livree")
        .group_by(Produit.nom)
        .order_by(func.sum(LigneLivraison.quantite).desc())
    ).all()
    return [{"produit": r[0], "quantite": int(r.quantite or 0)} for r in rows]


# -------- Canal interne signé (client / agent -> manager) --------
@app.post("/internal/events", status_code=202)
async def recevoir_evenement_interne(
    payload: InternalEvent,
    _: None = Depends(verify_internal_request),
):
    message = {
        "type": payload.type,
        "livraison_id": payload.livraison_id,
        "message": payload.message or f"Événement {payload.type} #{payload.livraison_id}",
    }
    if payload.data:
        message["data"] = payload.data
    await ws_manager.broadcast(message)
    return {"diffuse_a": len(ws_manager.active)}


# -------- Temps réel (WebSocket) --------
@app.websocket("/ws/dashboard")
async def ws_dashboard(websocket: WebSocket, token: str | None = None):
    if not token:
        await websocket.close(code=1008)
        return
    try:
        payload = decode_token(token)
    except HTTPException:
        await websocket.close(code=1008)
        return
    if payload.get("pending_2fa") or payload.get("role") != "manager":
        await websocket.close(code=1008)
        return

    await ws_manager.connect(websocket)
    try:
        await websocket.send_json({"type": "connected", "message": "Dashboard temps réel connecté"})
        while True:
            # Le client peut envoyer des pings; on garde la connexion ouverte.
            await websocket.receive_text()
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
    except Exception:
        ws_manager.disconnect(websocket)
