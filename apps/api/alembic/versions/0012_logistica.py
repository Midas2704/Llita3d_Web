"""Envíos del módulo Logística (dominio LOG)

Revision ID: 0012
Revises: 0011
Create Date: 2026-12-18

"""
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0012"
down_revision: Union[str, None] = "0011"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "envios",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "pedido_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("pedidos.id"),
            nullable=False,
            unique=True,
        ),
        sa.Column("pedido_referencia", sa.String(40), nullable=False),
        sa.Column("transportista", sa.String(120), nullable=True),
        sa.Column("tracking", sa.String(120), nullable=True),
        sa.Column("estado", sa.String(20), nullable=False, server_default="PREPARANDO"),
        sa.Column("historial", postgresql.JSONB(), nullable=False, server_default="[]"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_envios_pedido_id", "envios", ["pedido_id"])


def downgrade() -> None:
    op.drop_index("ix_envios_pedido_id", table_name="envios")
    op.drop_table("envios")
