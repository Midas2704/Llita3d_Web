"""Galería UGC: fotos de clientes mostrando sus piezas en contexto

Dominio CLI. Requiere aprobación de Jefa (visible=false por defecto) antes
de aparecer en /galeria.

Revision ID: 0053
Revises: 0045
Create Date: 2026-12-23

"""
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0053"
down_revision: Union[str, None] = "0045"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "fotos_clientes",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("cliente_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("pedido_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("foto_url", sa.String(500), nullable=False),
        sa.Column("descripcion", sa.String(280), nullable=False, server_default=""),
        sa.Column("visible", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("creado_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["cliente_id"], ["clientes.id"]),
        sa.ForeignKeyConstraint(["pedido_id"], ["pedidos.id"]),
    )
    op.create_index("ix_fotos_clientes_cliente_id", "fotos_clientes", ["cliente_id"])


def downgrade() -> None:
    op.drop_index("ix_fotos_clientes_cliente_id", table_name="fotos_clientes")
    op.drop_table("fotos_clientes")
