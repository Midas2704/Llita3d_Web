"""Favoritos de clientes (dominio CLI)

Lista de favoritos para clientes registrados: pueden marcar productos del
catálogo, productos de la tienda o trabajos del portafolio. item_id es texto
porque cada tabla de origen usa una clave primaria distinta (slug para
catálogo, id string para tienda, uuid para portafolio).

Revision ID: 0035
Revises: 0034
Create Date: 2026-12-22

"""
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0039"
down_revision: Union[str, None] = "0038"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

ITEM_TIPOS_FAVORITO = ("producto", "tienda", "portafolio")


def upgrade() -> None:
    bind = op.get_bind()
    item_tipo_enum = postgresql.ENUM(*ITEM_TIPOS_FAVORITO, name="item_tipo_favorito")
    item_tipo_enum.create(bind)
    item_tipo_enum = postgresql.ENUM(*ITEM_TIPOS_FAVORITO, name="item_tipo_favorito", create_type=False)

    op.create_table(
        "favoritos",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("cliente_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("item_tipo", item_tipo_enum, nullable=False),
        sa.Column("item_id", sa.String(160), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["cliente_id"], ["clientes.id"]),
    )
    op.create_index("ix_favoritos_cliente_id", "favoritos", ["cliente_id"])
    op.create_unique_constraint(
        "uq_favoritos_cliente_item", "favoritos", ["cliente_id", "item_tipo", "item_id"]
    )


def downgrade() -> None:
    op.drop_constraint("uq_favoritos_cliente_item", "favoritos", type_="unique")
    op.drop_index("ix_favoritos_cliente_id", table_name="favoritos")
    op.drop_table("favoritos")
    postgresql.ENUM(name="item_tipo_favorito").drop(op.get_bind())
