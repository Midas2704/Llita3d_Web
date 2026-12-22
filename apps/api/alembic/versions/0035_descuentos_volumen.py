"""Tabla descuentos_volumen: tramos de descuento automático por cantidad

Revision ID: 0035
Revises: 0034
Create Date: 2026-12-22

"""
import uuid
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0035"
down_revision: Union[str, None] = "0034"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    tabla = op.create_table(
        "descuentos_volumen",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("cantidad_minima", sa.Integer(), nullable=False),
        sa.Column("porcentaje", sa.Numeric(5, 2), nullable=False),
        sa.Column("activo", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("orden", sa.Integer(), nullable=False, server_default="0"),
    )
    op.bulk_insert(
        tabla,
        [
            {"id": uuid.uuid4(), "cantidad_minima": 5, "porcentaje": 5, "activo": True, "orden": 0},
            {"id": uuid.uuid4(), "cantidad_minima": 10, "porcentaje": 10, "activo": True, "orden": 1},
            {"id": uuid.uuid4(), "cantidad_minima": 20, "porcentaje": 15, "activo": True, "orden": 2},
        ],
    )


def downgrade() -> None:
    op.drop_table("descuentos_volumen")
