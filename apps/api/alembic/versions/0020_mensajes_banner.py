"""Mensajes del banner promocional configurable desde /admin/banner (dominio MKT)

Revision ID: 0020
Revises: 0019
Create Date: 2026-12-18

"""
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0020"
down_revision: Union[str, None] = "0019"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "mensajes_banner",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("texto", sa.String(200), nullable=False),
        sa.Column("icono", sa.String(10), nullable=False, server_default=""),
        sa.Column("activo", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("orden", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )


def downgrade() -> None:
    op.drop_table("mensajes_banner")
