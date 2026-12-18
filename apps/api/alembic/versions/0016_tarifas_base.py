"""Tarifario base personalizado por categoría (dominio COM)

Revision ID: 0016
Revises: 0015
Create Date: 2026-12-18

"""
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0016"
down_revision: Union[str, None] = "0015"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "tarifas_base",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("categoria", sa.String(80), nullable=False),
        sa.Column("descripcion", sa.Text(), nullable=False, server_default=""),
        sa.Column("precio_min", sa.Numeric(12, 2), nullable=False),
        sa.Column("precio_max", sa.Numeric(12, 2), nullable=False),
        sa.Column("cantidad_min", sa.Integer(), nullable=True),
        sa.Column("cantidad_max", sa.Integer(), nullable=True),
        sa.Column("unidad", sa.String(40), nullable=False),
        sa.Column("condicion", sa.Text(), nullable=False, server_default=""),
        sa.Column("activa", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("orden", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_tarifas_base_categoria", "tarifas_base", ["categoria"])


def downgrade() -> None:
    op.drop_index("ix_tarifas_base_categoria", table_name="tarifas_base")
    op.drop_table("tarifas_base")
