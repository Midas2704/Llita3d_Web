"""Campo peso_base_gramos en productos_catalogo para el configurador en vivo

Permite calcular un precio estimado en /producto/[slug] según color,
escala y acabado elegidos (peso base x factor de escala al cubo x precio
por gramo del material). Nullable: si no está configurado, el configurador
muestra el precio_desde del catálogo sin modificar.

Revision ID: 0035
Revises: 0034
Create Date: 2026-12-23

"""
from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "0035"
down_revision: Union[str, None] = "0034"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "productos_catalogo",
        sa.Column("peso_base_gramos", sa.Integer(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("productos_catalogo", "peso_base_gramos")
