"""Sistema de puntos y recompensas (dominio COM/CLI)

Agrega el programa de fidelización: configuracion_puntos (fila única
"global" con la tasa de acumulación y el valor de canje), movimientos_puntos
(historial de acumulación/canje/ajuste por cliente) y clientes.puntos_saldo
(cacheado, siempre recalculable sumando el historial).

Revision ID: 0046
Revises: 0042
Create Date: 2026-12-23

"""
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0047"
down_revision: Union[str, None] = "0045"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

CONFIGURACION_PUNTOS_TABLE = sa.table(
    "configuracion_puntos",
    sa.column("id", sa.String),
    sa.column("clp_por_punto", sa.Numeric),
    sa.column("valor_punto_clp", sa.Numeric),
    sa.column("activo", sa.Boolean),
)


def upgrade() -> None:
    op.add_column(
        "clientes",
        sa.Column("puntos_saldo", sa.Integer(), nullable=False, server_default="0"),
    )

    op.create_table(
        "configuracion_puntos",
        sa.Column("id", sa.String(length=20), primary_key=True),
        sa.Column("clp_por_punto", sa.Numeric(12, 2), nullable=False),
        sa.Column("valor_punto_clp", sa.Numeric(12, 2), nullable=False),
        sa.Column("activo", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.bulk_insert(
        CONFIGURACION_PUNTOS_TABLE,
        [{"id": "global", "clp_por_punto": 100, "valor_punto_clp": 10, "activo": True}],
    )

    tipo_movimiento_puntos = postgresql.ENUM(
        "ACUMULACION", "CANJE", "AJUSTE", name="tipo_movimiento_puntos", create_type=False
    )
    tipo_movimiento_puntos.create(op.get_bind(), checkfirst=True)

    op.create_table(
        "movimientos_puntos",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "cliente_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("clientes.id"),
            nullable=False,
        ),
        sa.Column(
            "pedido_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("pedidos.id"),
            nullable=True,
        ),
        sa.Column("tipo", tipo_movimiento_puntos, nullable=False),
        sa.Column("puntos", sa.Integer(), nullable=False),
        sa.Column("nota", sa.String(length=300), nullable=True),
        sa.Column("creado_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_movimientos_puntos_cliente_id", "movimientos_puntos", ["cliente_id"])


def downgrade() -> None:
    op.drop_index("ix_movimientos_puntos_cliente_id", table_name="movimientos_puntos")
    op.drop_table("movimientos_puntos")
    postgresql.ENUM(name="tipo_movimiento_puntos").drop(op.get_bind(), checkfirst=True)
    op.drop_table("configuracion_puntos")
    op.drop_column("clientes", "puntos_saldo")
