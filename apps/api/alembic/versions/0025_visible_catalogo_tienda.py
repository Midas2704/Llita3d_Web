"""Campo `visible` en productos_catalogo y productos_tienda, para poder
ocultar un producto de la web pública sin eliminarlo (igual que `visible`
en trabajos_portafolio, ver 0006).

Revision ID: 0025
Revises: 0024
Create Date: 2026-12-20

"""
from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "0025"
down_revision: Union[str, None] = "0024"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "productos_catalogo",
        sa.Column("visible", sa.Boolean(), nullable=False, server_default=sa.true()),
    )
    op.add_column(
        "productos_tienda",
        sa.Column("visible", sa.Boolean(), nullable=False, server_default=sa.true()),
    )


def downgrade() -> None:
    op.drop_column("productos_tienda", "visible")
    op.drop_column("productos_catalogo", "visible")
