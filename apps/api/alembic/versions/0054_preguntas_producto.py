"""Tabla preguntas_producto: preguntas y respuestas públicas en la ficha de
producto (como el Q&A de Amazon), pensadas para reducir preguntas
repetitivas por WhatsApp. Dominio COM.

Revision ID: 0054
Revises: 0042
Create Date: 2026-12-23

"""
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0054"
down_revision: Union[str, None] = "0042"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "preguntas_producto",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "producto_slug",
            sa.String(160),
            sa.ForeignKey("productos_catalogo.slug"),
            nullable=False,
        ),
        sa.Column("cliente_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("clientes.id"), nullable=True),
        sa.Column("nombre_preguntador", sa.String(120), nullable=True),
        sa.Column("pregunta", sa.Text(), nullable=False),
        sa.Column("respuesta", sa.Text(), nullable=True),
        sa.Column(
            "respondido_por_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id"), nullable=True
        ),
        sa.Column("creado_en", sa.DateTime(timezone=True), nullable=False),
        sa.Column("respondido_en", sa.DateTime(timezone=True), nullable=True),
        sa.Column("visible", sa.Boolean(), nullable=False, server_default=sa.true()),
    )
    op.create_index("ix_preguntas_producto_producto_slug", "preguntas_producto", ["producto_slug"])


def downgrade() -> None:
    op.drop_index("ix_preguntas_producto_producto_slug", table_name="preguntas_producto")
    op.drop_table("preguntas_producto")
