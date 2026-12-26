"""Columna `token_tracking` en pedidos: token público e independiente del id,
usado por /pedido/[token] para que el cliente siga su pedido sin login.

Revision ID: 0044
Revises: 0043
Create Date: 2026-12-22

"""
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0044"
down_revision: Union[str, None] = "0043"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("pedidos", sa.Column("token_tracking", postgresql.UUID(as_uuid=True), nullable=True))
    op.execute("UPDATE pedidos SET token_tracking = gen_random_uuid() WHERE token_tracking IS NULL")
    op.alter_column("pedidos", "token_tracking", nullable=False)
    op.create_unique_constraint("uq_pedidos_token_tracking", "pedidos", ["token_tracking"])
    op.create_index("ix_pedidos_token_tracking", "pedidos", ["token_tracking"])


def downgrade() -> None:
    op.drop_index("ix_pedidos_token_tracking", table_name="pedidos")
    op.drop_constraint("uq_pedidos_token_tracking", "pedidos", type_="unique")
    op.drop_column("pedidos", "token_tracking")
