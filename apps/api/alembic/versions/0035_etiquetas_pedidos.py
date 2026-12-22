"""Etiquetas libres en pedidos

Permite agrupar pedidos por evento, club o campaña (pedido de Jefa). Columna
de texto arreglo, vacía por defecto.

Revision ID: 0035
Revises: 0034
Create Date: 2026-12-22

"""
from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "0035"
down_revision: Union[str, None] = "0034"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "pedidos",
        sa.Column(
            "etiquetas",
            sa.ARRAY(sa.String()),
            nullable=False,
            server_default="{}",
        ),
    )


def downgrade() -> None:
    op.drop_column("pedidos", "etiquetas")
