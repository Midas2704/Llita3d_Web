"""Stock de figuras/piezas físicas (dominio INV)

Inventario de piezas ya impresas que Jefa mantiene de antemano (distinto del
stock de /tienda, que es para venta, y del inventario de filamento, que es
materia prima). Incluye historial de movimientos (entrada/salida/ajuste/daño).

Revision ID: 0036
Revises: 0035
Create Date: 2026-12-23

"""
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0036"
down_revision: Union[str, None] = "0035"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "stock_figuras",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("nombre", sa.String(120), nullable=False),
        sa.Column("descripcion", sa.String(500), nullable=False, server_default=""),
        sa.Column("categoria", sa.String(80), nullable=False, server_default=""),
        sa.Column("material", sa.String(20), nullable=False, server_default="PLA"),
        sa.Column("color", sa.String(60), nullable=False, server_default=""),
        sa.Column("cantidad_disponible", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("cantidad_en_proceso", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("cantidad_danada", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("costo_unitario", sa.Numeric(12, 2), nullable=True),
        sa.Column("foto_url", sa.String(300), nullable=True),
        sa.Column("notas", sa.String(1000), nullable=False, server_default=""),
        sa.Column("activo", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("creado_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column(
            "actualizado_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
        ),
    )

    op.create_table(
        "movimientos_stock_figuras",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("figura_id", postgresql.UUID(as_uuid=True), nullable=False, index=True),
        sa.Column("tipo", sa.String(20), nullable=False),
        sa.Column("cantidad", sa.Integer(), nullable=False),
        sa.Column("motivo", sa.String(300), nullable=False, server_default=""),
        sa.Column("pedido_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("creado_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["figura_id"], ["stock_figuras.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["pedido_id"], ["pedidos.id"]),
        sa.CheckConstraint(
            "tipo IN ('ENTRADA', 'SALIDA', 'AJUSTE', 'DANO')", name="ck_movimiento_stock_figura_tipo"
        ),
    )


def downgrade() -> None:
    op.drop_table("movimientos_stock_figuras")
    op.drop_table("stock_figuras")
