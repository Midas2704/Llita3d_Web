"""Drop semanal de edición limitada (dominio COM), implementado completo
pero desactivado por defecto (activo=False): Jefa lo configura y activa
desde /admin/drops cuando tenga público.

Revision ID: 0035
Revises: 0034
Create Date: 2026-12-23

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
        "drops",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("titulo", sa.String(200), nullable=False),
        sa.Column("descripcion", sa.Text(), nullable=False, server_default=""),
        sa.Column("foto_url", sa.String(500), nullable=True),
        sa.Column("precio", sa.Integer(), nullable=False),
        sa.Column("unidades_disponibles", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("unidades_vendidas", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("fecha_lanzamiento", sa.DateTime(timezone=True), nullable=False),
        sa.Column("activo", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("producto_tienda_id", sa.String(40), nullable=True),
        sa.Column("creado_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("actualizado_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["producto_tienda_id"], ["productos_tienda.id"]),
    )


def downgrade() -> None:
    op.drop_table("drops")
