"""Descuentos por producto, descuento de transferencia configurable y
tarifas de envío por región (dominios COM/LOG)

Revision ID: 0015
Revises: 0014
Create Date: 2026-12-18

"""
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0015"
down_revision: Union[str, None] = "0014"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "productos_catalogo", sa.Column("precio_original", sa.Numeric(12, 2), nullable=True)
    )
    op.add_column("productos_catalogo", sa.Column("descuento_pct", sa.Integer(), nullable=True))
    op.add_column(
        "productos_tienda", sa.Column("precio_original", sa.Numeric(12, 2), nullable=True)
    )
    op.add_column("productos_tienda", sa.Column("descuento_pct", sa.Integer(), nullable=True))

    op.create_table(
        "configuracion_pagos",
        sa.Column("id", sa.String(20), primary_key=True),
        sa.Column("descuento_transferencia_pct", sa.Numeric(5, 4), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.execute(
        "INSERT INTO configuracion_pagos (id, descuento_transferencia_pct) "
        "VALUES ('global', 0.035)"
    )

    op.create_table(
        "tarifas_envio",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("region", sa.String(80), nullable=False),
        sa.Column("precio", sa.Numeric(12, 2), nullable=False),
        sa.Column("activa", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("creada_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )

    op.add_column("pedidos", sa.Column("region_envio", sa.String(80), nullable=True))
    op.add_column("pedidos", sa.Column("costo_envio", sa.Numeric(12, 2), nullable=True))


def downgrade() -> None:
    op.drop_column("pedidos", "costo_envio")
    op.drop_column("pedidos", "region_envio")
    op.drop_table("tarifas_envio")
    op.drop_table("configuracion_pagos")
    op.drop_column("productos_tienda", "descuento_pct")
    op.drop_column("productos_tienda", "precio_original")
    op.drop_column("productos_catalogo", "descuento_pct")
    op.drop_column("productos_catalogo", "precio_original")
