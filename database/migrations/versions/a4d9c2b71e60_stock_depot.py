"""stock par depot, annulation et RLS

Revision ID: a4d9c2b71e60
Revises: c63b90335318
Create Date: 2026-12-29 23:45:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a4d9c2b71e60'
down_revision: Union[str, Sequence[str], None] = 'c63b90335318'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _remplacer_contrainte_statut(statuts: str) -> None:
    # Une base créée avec schema.sql porte le nom généré par PostgreSQL.
    op.execute("ALTER TABLE livraison DROP CONSTRAINT IF EXISTS ck_statut")
    op.execute("ALTER TABLE livraison DROP CONSTRAINT IF EXISTS livraison_statut_check")
    op.create_check_constraint("ck_statut", "livraison", f"statut in ({statuts})")


def upgrade() -> None:
    """Crée le stock par dépôt et autorise l'annulation d'une livraison."""
    op.create_table(
        "stock_depot",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), nullable=False),
        sa.Column("point_depot_id", sa.BigInteger(), nullable=False),
        sa.Column("produit_id", sa.BigInteger(), nullable=False),
        sa.Column("quantite", sa.Integer(), server_default=sa.text("0"), nullable=False),
        sa.Column("seuil_alerte", sa.Integer(), server_default=sa.text("5"), nullable=False),
        sa.CheckConstraint("quantite >= 0", name="ck_stock_quantite"),
        sa.CheckConstraint("seuil_alerte >= 0", name="ck_stock_seuil"),
        sa.ForeignKeyConstraint(["point_depot_id"], ["point_depot.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["produit_id"], ["produit.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("point_depot_id", "produit_id", name="uq_stock_depot_produit"),
    )
    _remplacer_contrainte_statut("'en_attente', 'en_cours', 'livree', 'annulee'")

    # Sans politique, RLS ferme l'API publique de Supabase. Les services se
    # connectent en propriétaire des tables et ne sont pas concernés.
    for table in ("stock_depot", "parametre", "alembic_version"):
        op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")


def downgrade() -> None:
    """Retour arrière, refusé par la contrainte s'il existe des livraisons annulées."""
    _remplacer_contrainte_statut("'en_attente', 'en_cours', 'livree'")
    for table in ("parametre", "alembic_version"):
        op.execute(f"ALTER TABLE {table} DISABLE ROW LEVEL SECURITY")
    op.drop_table("stock_depot")
