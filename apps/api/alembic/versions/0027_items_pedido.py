"""Tabla items_pedido: desglose de un pedido con más de un producto, para
soportar el carrito de /tienda (un solo pedido con varios ítems). Las
columnas producto_slug/producto_nombre/cantidad/total de `pedidos` siguen
existiendo como resumen agregado, sin cambios.

Revision ID: 0027
Revises: 0026
Create Date: 2026-12-20

"""
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0027"
down_revision: Union[str, None] = "0026"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "items_pedido",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("pedido_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("pedidos.id"), nullable=False),
        sa.Column("producto_slug", sa.String(120), nullable=False),
        sa.Column("producto_nombre", sa.String(200), nullable=False),
        sa.Column("cantidad", sa.Integer(), nullable=False),
        sa.Column("precio_unitario", sa.Numeric(12, 2), nullable=False),
        sa.Column("subtotal", sa.Numeric(12, 2), nullable=False),
    )
    op.create_index("ix_items_pedido_pedido_id", "items_pedido", ["pedido_id"])


def downgrade() -> None:
    op.drop_index("ix_items_pedido_pedido_id", table_name="items_pedido")
    op.drop_table("items_pedido")
