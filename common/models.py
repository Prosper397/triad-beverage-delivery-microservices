"""Modèles SQLAlchemy partagés par les 3 microservices."""
from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    BigInteger, Boolean, CheckConstraint, DateTime, Float, ForeignKey,
    Identity, Index, Integer, Numeric, Text, UniqueConstraint, func, text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


class Utilisateur(Base):
    __tablename__ = "utilisateur"
    __table_args__ = (
        CheckConstraint("role in ('client', 'agent', 'manager')", name="ck_role"),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(always=True), primary_key=True)
    nom: Mapped[str] = mapped_column(Text, nullable=False)
    telephone: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    mot_de_passe_hash: Mapped[str] = mapped_column(Text, nullable=False)
    role: Mapped[str] = mapped_column(Text, nullable=False)
    deux_fa_actif: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default=text("false"), nullable=False
    )
    totp_secret: Mapped[str | None] = mapped_column(Text)
    visite_3d_debloquee: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default=text("false"), nullable=False
    )
    cree_le: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    livraisons_agent: Mapped[list["Livraison"]] = relationship(
        back_populates="agent", foreign_keys="Livraison.agent_id"
    )
    commandes: Mapped[list["Livraison"]] = relationship(
        back_populates="client", foreign_keys="Livraison.client_id"
    )


class PointDepot(Base):
    __tablename__ = "point_depot"

    id: Mapped[int] = mapped_column(BigInteger, Identity(always=True), primary_key=True)
    nom: Mapped[str] = mapped_column(Text, nullable=False)
    adresse: Mapped[str | None] = mapped_column(Text)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)

    livraisons: Mapped[list["Livraison"]] = relationship(back_populates="point_depot")


class Produit(Base):
    __tablename__ = "produit"
    __table_args__ = (
        CheckConstraint("prix >= 0", name="ck_produit_prix"),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(always=True), primary_key=True)
    nom: Mapped[str] = mapped_column(Text, nullable=False)
    type: Mapped[str] = mapped_column(Text, nullable=False)
    prix: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    image_url: Mapped[str | None] = mapped_column(Text)


class StockDepot(Base):
    """Quantité vendable d'un produit dans un dépôt. Sans ligne, le produit est en rupture."""

    __tablename__ = "stock_depot"
    __table_args__ = (
        UniqueConstraint("point_depot_id", "produit_id", name="uq_stock_depot_produit"),
        CheckConstraint("quantite >= 0", name="ck_stock_quantite"),
        CheckConstraint("seuil_alerte >= 0", name="ck_stock_seuil"),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(always=True), primary_key=True)
    point_depot_id: Mapped[int] = mapped_column(
        ForeignKey("point_depot.id", ondelete="CASCADE"), nullable=False
    )
    produit_id: Mapped[int] = mapped_column(
        ForeignKey("produit.id", ondelete="CASCADE"), nullable=False
    )
    quantite: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default=text("0")
    )
    seuil_alerte: Mapped[int] = mapped_column(
        Integer, nullable=False, default=5, server_default=text("5")
    )


class Parametre(Base):
    """Paramètres métier modifiables par le gestionnaire (clé / valeur)."""

    __tablename__ = "parametre"

    cle: Mapped[str] = mapped_column(Text, primary_key=True)
    valeur: Mapped[str] = mapped_column(Text, nullable=False)


class Livraison(Base):
    __tablename__ = "livraison"
    __table_args__ = (
        CheckConstraint(
            "statut in ('en_attente', 'en_cours', 'livree', 'annulee')", name="ck_statut"
        ),
        CheckConstraint("montant_percu >= 0", name="ck_livraison_montant"),
        Index("idx_livraison_agent", "agent_id"),
        Index("idx_livraison_client", "client_id"),
        Index("idx_livraison_depot", "point_depot_id"),
        Index("idx_livraison_statut", "statut"),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(always=True), primary_key=True)
    client_id: Mapped[int | None] = mapped_column(ForeignKey("utilisateur.id"))
    agent_id: Mapped[int | None] = mapped_column(ForeignKey("utilisateur.id"))
    client_telephone: Mapped[str] = mapped_column(Text, nullable=False)
    point_depot_id: Mapped[int | None] = mapped_column(ForeignKey("point_depot.id"))
    statut: Mapped[str] = mapped_column(
        Text, nullable=False, default="en_attente", server_default=text("'en_attente'")
    )
    latitude: Mapped[float | None] = mapped_column(Float)
    longitude: Mapped[float | None] = mapped_column(Float)
    montant_percu: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=0, server_default=text("0")
    )
    date_heure: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    agent: Mapped["Utilisateur | None"] = relationship(
        back_populates="livraisons_agent", foreign_keys=[agent_id]
    )
    client: Mapped["Utilisateur | None"] = relationship(
        back_populates="commandes", foreign_keys=[client_id]
    )
    point_depot: Mapped["PointDepot | None"] = relationship(back_populates="livraisons")
    lignes: Mapped[list["LigneLivraison"]] = relationship(
        back_populates="livraison", cascade="all, delete-orphan"
    )


class LigneLivraison(Base):
    __tablename__ = "ligne_livraison"
    __table_args__ = (
        CheckConstraint("quantite > 0", name="ck_ligne_quantite"),
        CheckConstraint("prix_unitaire >= 0", name="ck_ligne_prix"),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(always=True), primary_key=True)
    livraison_id: Mapped[int] = mapped_column(
        ForeignKey("livraison.id", ondelete="CASCADE"), nullable=False
    )
    produit_id: Mapped[int] = mapped_column(ForeignKey("produit.id"), nullable=False)
    quantite: Mapped[int] = mapped_column(Integer, nullable=False)
    prix_unitaire: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)

    livraison: Mapped["Livraison"] = relationship(back_populates="lignes")
    produit: Mapped["Produit"] = relationship()
