"""Campo `destacado` en productos_catalogo para elegir qué aparece en el home

Revision ID: 0021
Revises: 0020
Create Date: 2026-12-19

"""
from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "0021"
down_revision: Union[str, None] = "0020"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "productos_catalogo",
        sa.Column("destacado", sa.Boolean(), nullable=False, server_default=sa.false()),
    )


def downgrade() -> None:
    op.drop_column("productos_catalogo", "destacado")
