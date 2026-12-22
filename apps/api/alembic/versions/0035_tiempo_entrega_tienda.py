"""Agrega tiempo estimado de entrega a productos de tienda

Catálogo (productos_catalogo) ya tenía este dato como plazo_estimado desde
la migración 0008/0019. Tienda (compra inmediata) no lo tenía.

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
        "productos_tienda",
        sa.Column("tiempo_entrega", sa.String(length=100), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("productos_tienda", "tiempo_entrega")
