"""Agrega FLOW al enum metodo_pago (Mercado Pago/Flow en checkout)

Revision ID: 0014
Revises: 0013
Create Date: 2026-12-18

"""
from typing import Sequence, Union

from alembic import op

revision: str = "0014"
down_revision: Union[str, None] = "0013"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("ALTER TYPE metodo_pago ADD VALUE IF NOT EXISTS 'FLOW'")


def downgrade() -> None:
    # Postgres no soporta quitar un valor de un enum directamente. No hay
    # downgrade real; si hace falta revertir, hay que recrear el tipo.
    pass
