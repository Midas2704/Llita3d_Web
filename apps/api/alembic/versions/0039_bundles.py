"""Packs/bundles temáticos en la tienda (dominio COM)

Revision ID: 0035
Revises: 0034
Create Date: 2026-12-23

"""
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0039"
down_revision: Union[str, None] = "0038"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "bundles",
        sa.Column("id", sa.String(40), primary_key=True),
        sa.Column("nombre", sa.String(200), nullable=False),
        sa.Column("descripcion", sa.Text(), nullable=False, server_default=""),
        sa.Column("imagen", sa.String(500), nullable=True),
        sa.Column("precio", sa.Integer(), nullable=False),
        sa.Column("estado", sa.String(20), nullable=False, server_default="DISPONIBLE"),
        sa.Column("stock", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("visible", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("creado_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("actualizado_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )

    op.create_table(
        "bundle_items",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("bundle_id", sa.String(40), sa.ForeignKey("bundles.id"), nullable=False),
        sa.Column("producto_tipo", sa.String(20), nullable=False),
        sa.Column("producto_id", sa.String(160), nullable=False),
        sa.Column("producto_nombre", sa.String(200), nullable=False),
        sa.Column("precio_unitario", sa.Numeric(12, 2), nullable=False),
        sa.Column("cantidad", sa.Integer(), nullable=False, server_default="1"),
    )
    op.create_index("ix_bundle_items_bundle_id", "bundle_items", ["bundle_id"])


def downgrade() -> None:
    op.drop_index("ix_bundle_items_bundle_id", table_name="bundle_items")
    op.drop_table("bundle_items")
    op.drop_table("bundles")
