"""baseline schema

Revision ID: 5d87f45c46b6
Revises:
Create Date: 2026-11-16 13:41:20.239511

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '5d87f45c46b6'
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Crée le schéma initial (équivalent de database/schema.sql)."""
    op.create_table(
        "utilisateur",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), nullable=False),
        sa.Column("nom", sa.Text(), nullable=False),
        sa.Column("telephone", sa.Text(), nullable=False),
        sa.Column("mot_de_passe_hash", sa.Text(), nullable=False),
        sa.Column("role", sa.Text(), nullable=False),
        sa.Column("deux_fa_actif", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("totp_secret", sa.Text(), nullable=True),
        sa.Column("visite_3d_debloquee", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("cree_le", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.CheckConstraint("role in ('client', 'agent', 'manager')", name="ck_role"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("telephone"),
    )

    op.create_table(
        "point_depot",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), nullable=False),
        sa.Column("nom", sa.Text(), nullable=False),
        sa.Column("adresse", sa.Text(), nullable=True),
        sa.Column("latitude", sa.Float(), nullable=False),
        sa.Column("longitude", sa.Float(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_table(
        "produit",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), nullable=False),
        sa.Column("nom", sa.Text(), nullable=False),
        sa.Column("type", sa.Text(), nullable=False),
        sa.Column("prix", sa.Numeric(12, 2), nullable=False),
        sa.CheckConstraint("prix >= 0", name="ck_produit_prix"),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_table(
        "livraison",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), nullable=False),
        sa.Column("client_id", sa.BigInteger(), nullable=True),
        sa.Column("agent_id", sa.BigInteger(), nullable=True),
        sa.Column("client_telephone", sa.Text(), nullable=False),
        sa.Column("point_depot_id", sa.BigInteger(), nullable=True),
        sa.Column("statut", sa.Text(), server_default=sa.text("'en_attente'"), nullable=False),
        sa.Column("latitude", sa.Float(), nullable=True),
        sa.Column("longitude", sa.Float(), nullable=True),
        sa.Column("montant_percu", sa.Numeric(12, 2), server_default=sa.text("0"), nullable=False),
        sa.Column("date_heure", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.CheckConstraint("statut in ('en_attente', 'en_cours', 'livree')", name="ck_statut"),
        sa.CheckConstraint("montant_percu >= 0", name="ck_livraison_montant"),
        sa.ForeignKeyConstraint(["agent_id"], ["utilisateur.id"]),
        sa.ForeignKeyConstraint(["client_id"], ["utilisateur.id"]),
        sa.ForeignKeyConstraint(["point_depot_id"], ["point_depot.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_table(
        "ligne_livraison",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), nullable=False),
        sa.Column("livraison_id", sa.BigInteger(), nullable=False),
        sa.Column("produit_id", sa.BigInteger(), nullable=False),
        sa.Column("quantite", sa.Integer(), nullable=False),
        sa.Column("prix_unitaire", sa.Numeric(12, 2), nullable=False),
        sa.CheckConstraint("quantite > 0", name="ck_ligne_quantite"),
        sa.CheckConstraint("prix_unitaire >= 0", name="ck_ligne_prix"),
        sa.ForeignKeyConstraint(["livraison_id"], ["livraison.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["produit_id"], ["produit.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_index("idx_livraison_agent", "livraison", ["agent_id"], unique=False)
    op.create_index("idx_livraison_client", "livraison", ["client_id"], unique=False)
    op.create_index("idx_livraison_depot", "livraison", ["point_depot_id"], unique=False)
    op.create_index("idx_livraison_statut", "livraison", ["statut"], unique=False)


def downgrade() -> None:
    """Supprime le schéma initial."""
    op.drop_index("idx_livraison_statut", table_name="livraison")
    op.drop_index("idx_livraison_depot", table_name="livraison")
    op.drop_index("idx_livraison_client", table_name="livraison")
    op.drop_index("idx_livraison_agent", table_name="livraison")
    op.drop_table("ligne_livraison")
    op.drop_table("livraison")
    op.drop_table("produit")
    op.drop_table("point_depot")
    op.drop_table("utilisateur")
