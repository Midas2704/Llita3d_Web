"""Carrito persistente en servidor (dominio CLI)

Guarda el carrito de /tienda por cliente para sincronizarlo entre
dispositivos (el carrito de invitado sigue viviendo solo en localStorage,
ver apps/web/components/carrito/CartContext.tsx).

Revision ID: 0035
Revises: 0034
Create Date: 2026-12-22

"""
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0035"
down_revision: Union[str, None] = "0034"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "carrito_items",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("cliente_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("producto_tienda_id", sa.String(40), nullable=False),
        sa.Column("cantidad", sa.Integer(), nullable=False),
        sa.Column("creado_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("actualizado_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["cliente_id"], ["clientes.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["producto_tienda_id"], ["productos_tienda.id"], ondelete="CASCADE"),
        sa.UniqueConstraint("cliente_id", "producto_tienda_id", name="uq_carrito_items_cliente_producto"),
    )
    op.create_index("ix_carrito_items_cliente_id", "carrito_items", ["cliente_id"])


def downgrade() -> None:
    op.drop_index("ix_carrito_items_cliente_id", table_name="carrito_items")
    op.drop_table("carrito_items")
