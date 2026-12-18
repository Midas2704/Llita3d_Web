"""Oportunidades y notas internas de CRM (dominio CRM)

Revision ID: 0009
Revises: 0008
Create Date: 2026-12-18

"""
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0009"
down_revision: Union[str, None] = "0008"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "oportunidades",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("titulo", sa.String(200), nullable=False),
        sa.Column("cliente_nombre", sa.String(200), nullable=False),
        sa.Column("cliente_email", sa.String(255), nullable=False),
        sa.Column("cliente_telefono", sa.String(30), nullable=False, server_default=""),
        sa.Column("valor_estimado", sa.Numeric(12, 2), nullable=True),
        sa.Column("origen", sa.String(20), nullable=False, server_default="MANUAL"),
        sa.Column("etapa", sa.String(20), nullable=False, server_default="NUEVO"),
        sa.Column("historial", postgresql.JSONB(), nullable=False, server_default="[]"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_oportunidades_cliente_email", "oportunidades", ["cliente_email"])

    op.create_table(
        "notas_internas",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "cliente_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("clientes.id"),
            nullable=False,
        ),
        sa.Column("autor", sa.String(120), nullable=False),
        sa.Column("texto", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_notas_internas_cliente_id", "notas_internas", ["cliente_id"])


def downgrade() -> None:
    op.drop_index("ix_notas_internas_cliente_id", table_name="notas_internas")
    op.drop_table("notas_internas")
    op.drop_index("ix_oportunidades_cliente_email", table_name="oportunidades")
    op.drop_table("oportunidades")
