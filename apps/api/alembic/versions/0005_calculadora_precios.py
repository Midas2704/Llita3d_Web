"""Configuración de precios de la calculadora (dominio PRO)

Revision ID: 0004
Revises: 0003
Create Date: 2026-12-18

"""
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0005"
down_revision: Union[str, None] = "0004"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

MATERIALES_IMPRESION = ("PLA", "PETG", "TPU", "ABS", "OTRO")


def upgrade() -> None:
    bind = op.get_bind()

    material_enum = postgresql.ENUM(*MATERIALES_IMPRESION, name="material_impresion")
    material_enum.create(bind)
    material_enum = postgresql.ENUM(*MATERIALES_IMPRESION, name="material_impresion", create_type=False)

    op.create_table(
        "configuraciones_precio_material",
        sa.Column("material", material_enum, primary_key=True),
        sa.Column("precio_gramo_clp", sa.Numeric(10, 2), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )

    op.create_table(
        "parametros_calculadora",
        sa.Column("id", sa.String(20), primary_key=True),
        sa.Column("costo_hora_maquina_clp", sa.Numeric(10, 2), nullable=False),
        sa.Column("costo_kwh_clp", sa.Numeric(10, 2), nullable=False),
        sa.Column("potencia_maquina_kw", sa.Numeric(6, 3), nullable=False),
        sa.Column("overhead_pct", sa.Numeric(5, 2), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )


def downgrade() -> None:
    op.drop_table("parametros_calculadora")
    op.drop_table("configuraciones_precio_material")
    postgresql.ENUM(name="material_impresion").drop(op.get_bind())
