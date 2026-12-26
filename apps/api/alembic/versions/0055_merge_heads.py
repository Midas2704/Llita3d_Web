"""Merge de heads divergentes (0043/0044/0054)

Varios PRs en paralelo crearon migraciones independientes a partir de 0042
(0043 push_subscriptions, 0044 token_tracking_pedido, 0054 preguntas_producto)
sin verse entre sí, dejando 3 heads de Alembic en main. Esta migración de
merge (sin cambios de esquema propios) los une en un solo head para que
`alembic upgrade head` vuelva a funcionar sin ambigüedad.

Revision ID: 0055
Revises: 0043, 0044, 0054
Create Date: 2026-12-26

"""
from typing import Sequence, Union

revision: str = "0055"
down_revision: Union[str, None] = ("0043", "0044", "0054")
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
