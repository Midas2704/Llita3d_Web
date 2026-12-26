"""Tiers de cliente (Normal/Club/VIP) y descuento personalizado por cliente

Club de clientes recurrentes/fidelización pedido por Jefa: tiers con %
de descuento fijo (aplicado en /tienda y el cotizador), más un
descuento_personalizado_pct por cliente para casos negociados aparte
(ej. un club deportivo con precio especial) que sobreescribe el del tier.

Revision ID: 0035
Revises: 0034
Create Date: 2026-12-22

"""
import uuid
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0040"
down_revision: Union[str, None] = "0039"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

TIERS_CLIENTE_TABLE = sa.table(
    "tiers_cliente",
    sa.column("id", postgresql.UUID(as_uuid=True)),
    sa.column("nombre", sa.String),
    sa.column("descuento_porcentaje", sa.Integer),
    sa.column("descripcion", sa.Text),
    sa.column("color_badge", sa.String),
    sa.column("activo", sa.Boolean),
    sa.column("orden", sa.Integer),
)

TIERS_SEMILLA = [
    ("Normal", 0, "Cliente sin beneficios especiales.", "#6B7280", 0),
    ("Club", 10, "Cliente recurrente: 10% de descuento en tienda y cotizador.", "#2563EB", 1),
    ("VIP", 15, "Cliente VIP: 15% de descuento en tienda y cotizador.", "#F59E0B", 2),
]


def upgrade() -> None:
    op.create_table(
        "tiers_cliente",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("nombre", sa.String(40), nullable=False),
        sa.Column("descuento_porcentaje", sa.Integer, nullable=False, server_default="0"),
        sa.Column("descripcion", sa.Text(), nullable=False, server_default=""),
        sa.Column("color_badge", sa.String(7), nullable=False, server_default="#2563EB"),
        sa.Column("activo", sa.Boolean, nullable=False, server_default="true"),
        sa.Column("orden", sa.Integer, nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_unique_constraint("uq_tiers_cliente_nombre", "tiers_cliente", ["nombre"])

    op.bulk_insert(
        TIERS_CLIENTE_TABLE,
        [
            {
                "id": uuid.uuid4(),
                "nombre": nombre,
                "descuento_porcentaje": descuento,
                "descripcion": descripcion,
                "color_badge": color,
                "activo": True,
                "orden": orden,
            }
            for nombre, descuento, descripcion, color, orden in TIERS_SEMILLA
        ],
    )

    op.add_column(
        "clientes",
        sa.Column("tier_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tiers_cliente.id"), nullable=True),
    )
    op.add_column("clientes", sa.Column("descuento_personalizado_pct", sa.Integer(), nullable=True))
    op.add_column(
        "clientes", sa.Column("nombre_organizacion", sa.String(200), nullable=False, server_default="")
    )
    op.add_column(
        "clientes", sa.Column("tier_historial", postgresql.JSONB(), nullable=False, server_default="[]")
    )
    op.create_index("ix_clientes_tier_id", "clientes", ["tier_id"])


def downgrade() -> None:
    op.drop_index("ix_clientes_tier_id", table_name="clientes")
    op.drop_column("clientes", "tier_historial")
    op.drop_column("clientes", "nombre_organizacion")
    op.drop_column("clientes", "descuento_personalizado_pct")
    op.drop_column("clientes", "tier_id")
    op.drop_constraint("uq_tiers_cliente_nombre", "tiers_cliente", type_="unique")
    op.drop_table("tiers_cliente")
