"""Agenda de contenido para redes sociales (posts_rrss, dominio MKT)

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
        "posts_rrss",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("fecha_programada", sa.DateTime(timezone=True), nullable=False),
        sa.Column("red_social", sa.String(length=20), nullable=False, server_default="TODAS"),
        sa.Column("texto", sa.Text(), nullable=False),
        sa.Column("foto_url", sa.String(length=500), nullable=True),
        sa.Column("estado", sa.String(length=20), nullable=False, server_default="BORRADOR"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_posts_rrss_fecha_programada", "posts_rrss", ["fecha_programada"])


def downgrade() -> None:
    op.drop_index("ix_posts_rrss_fecha_programada", table_name="posts_rrss")
    op.drop_table("posts_rrss")
