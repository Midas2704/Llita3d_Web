"""Calificaciones de pedido (dominio COM)

Revision ID: 0006
Revises: 0005
Create Date: 2026-12-18

"""
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0007"
down_revision: Union[str, None] = "0006"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "calificaciones_pedido",
        sa.Column("pedido_id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("estrellas", sa.Integer(), nullable=False),
        sa.Column("comentario", sa.String(500), nullable=True),
        sa.Column("creado_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["pedido_id"], ["pedidos.id"]),
        sa.CheckConstraint("estrellas BETWEEN 1 AND 5", name="ck_calificacion_estrellas"),
    )


def downgrade() -> None:
    op.drop_table("calificaciones_pedido")
