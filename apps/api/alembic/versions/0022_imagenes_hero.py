"""Campo `imagenes_hero` en configuracion_marca para administrar las fotos del hero

Revision ID: 0022
Revises: 0021
Create Date: 2026-12-19

"""
from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "0022"
down_revision: Union[str, None] = "0021"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "configuracion_marca",
        sa.Column(
            "imagenes_hero",
            sa.ARRAY(sa.String()),
            nullable=False,
            server_default="{}",
        ),
    )


def downgrade() -> None:
    op.drop_column("configuracion_marca", "imagenes_hero")
