"""Órdenes de taller e inventario de filamentos (dominios PRO/INV)

Revision ID: 0010
Revises: 0009
Create Date: 2026-12-18

"""
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0010"
down_revision: Union[str, None] = "0009"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# El enum "material_impresion" ya existe desde la migración 0005.
MATERIAL_IMPRESION = postgresql.ENUM(
    "PLA", "PETG", "TPU", "ABS", "OTRO", name="material_impresion", create_type=False
)


def upgrade() -> None:
    op.create_table(
        "ordenes_taller",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("pedido_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("pedido_referencia", sa.String(40), nullable=True),
        sa.Column("producto_nombre", sa.String(200), nullable=False),
        sa.Column("cantidad", sa.Integer(), nullable=False),
        sa.Column("estado", sa.String(20), nullable=False, server_default="EN_COLA"),
        sa.Column("impresora", sa.String(40), nullable=True),
        sa.Column("material_usado", sa.String(120), nullable=True),
        sa.Column("gramos_usados", sa.Numeric(10, 2), nullable=True),
        sa.Column("fecha_entrega_estimada", sa.Date(), nullable=True),
        sa.Column("tiempo_estimado_horas", sa.Numeric(6, 2), nullable=True),
        sa.Column("hora_inicio_impresion", sa.DateTime(timezone=True), nullable=True),
        sa.Column("prioridad", sa.Integer(), nullable=True),
        sa.Column("historial", postgresql.JSONB(), nullable=False, server_default="[]"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_ordenes_taller_pedido_id", "ordenes_taller", ["pedido_id"])

    op.create_table(
        "items_inventario",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("nombre", sa.String(120), nullable=False),
        sa.Column("color", sa.String(60), nullable=False),
        sa.Column("color_hex", sa.String(7), nullable=False, server_default="#000000"),
        sa.Column("marca", sa.String(80), nullable=False, server_default=""),
        sa.Column("material", MATERIAL_IMPRESION, nullable=False),
        sa.Column("cantidad_gramos", sa.Numeric(10, 2), nullable=False),
        sa.Column("stock_minimo_gramos", sa.Numeric(10, 2), nullable=False),
        sa.Column("actualizado_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )


def downgrade() -> None:
    op.drop_table("items_inventario")
    op.drop_index("ix_ordenes_taller_pedido_id", table_name="ordenes_taller")
    op.drop_table("ordenes_taller")
