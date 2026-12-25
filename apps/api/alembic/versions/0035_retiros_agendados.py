"""Agenda de retiro en persona (dominio COM)

El cliente agenda fecha/hora de retiro de un pedido LISTO (retiro en taller,
region_envio=None); COMERCIAL/SUPERADMIN confirman o reagendan desde
/admin/agenda.

Revision ID: 0035
Revises: 0034
Create Date: 2026-12-22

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
        "retiros_agendados",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("pedido_id", postgresql.UUID(as_uuid=True), nullable=False, unique=True),
        sa.Column("fecha_retiro", sa.Date(), nullable=False),
        sa.Column("hora_retiro", sa.Time(), nullable=False),
        sa.Column("confirmado", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("notas_cliente", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["pedido_id"], ["pedidos.id"]),
    )
    op.create_index(
        "ix_retiros_agendados_pedido_id", "retiros_agendados", ["pedido_id"], unique=True
    )


def downgrade() -> None:
    op.drop_index("ix_retiros_agendados_pedido_id", table_name="retiros_agendados")
    op.drop_table("retiros_agendados")
