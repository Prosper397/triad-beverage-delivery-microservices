"""parametres metier

Revision ID: 7c1d2e3f4a5b
Revises: 5d87f45c46b6
Create Date: 2026-12-02 10:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '7c1d2e3f4a5b'
down_revision: Union[str, Sequence[str], None] = '5d87f45c46b6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Ajoute les paramètres métier modifiables par le gestionnaire."""
    op.create_table(
        "parametre",
        sa.Column("cle", sa.Text(), nullable=False),
        sa.Column("valeur", sa.Text(), nullable=False),
        sa.PrimaryKeyConstraint("cle"),
    )


def downgrade() -> None:
    """Supprime les paramètres métier."""
    op.drop_table("parametre")
