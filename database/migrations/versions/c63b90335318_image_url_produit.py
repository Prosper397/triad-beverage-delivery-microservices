"""image_url produit

Revision ID: c63b90335318
Revises: 7c1d2e3f4a5b
Create Date: 2026-12-03 23:52:49.028892

"""
from typing import Sequence, Union

from alembic import op


# revision identifiers, used by Alembic.
revision: str = 'c63b90335318'
down_revision: Union[str, Sequence[str], None] = '7c1d2e3f4a5b'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Ajoute image_url sans échouer si la colonne existe déjà."""
    op.execute("ALTER TABLE produit ADD COLUMN IF NOT EXISTS image_url TEXT")


def downgrade() -> None:
    """Retire image_url sans échouer si elle a déjà été supprimée."""
    op.execute("ALTER TABLE produit DROP COLUMN IF EXISTS image_url")
