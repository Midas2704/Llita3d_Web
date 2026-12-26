"""Prioridad manual en pedidos (0=normal, 1=urgente, 2=critico)

Permite a Jefa priorizar qué pedido atender primero cuando dos tienen la
misma fecha pero uno es más complejo o urgente. Independiente de la
prioridad de la cola de taller (OrdenTaller.prioridad, PR #21): esta es
visible desde /admin/pedidos y no depende de que exista una orden de taller.

Revision ID: 0035
Revises: 0034
Create Date: 2026-12-23

"""
from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "0039"
down_revision: Union[str, None] = "0038"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "pedidos", sa.Column("prioridad", sa.Integer(), nullable=False, server_default="0")
    )


def downgrade() -> None:
    op.drop_column("pedidos", "prioridad")
