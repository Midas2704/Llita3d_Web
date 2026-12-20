"""Verificación de email para cuentas de cliente (dominio CLI). Agrega
email_verificado + token de verificación (hash SHA-256, nunca el valor en
texto plano) a la tabla `clientes` existente, en vez de una tabla aparte
(no hace falta historial, solo el token vigente).

Revision ID: 0029
Revises: 0028
Create Date: 2026-12-20

"""
from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "0029"
down_revision: Union[str, None] = "0028"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "clientes",
        sa.Column("email_verificado", sa.Boolean(), nullable=False, server_default=sa.false()),
    )
    op.add_column(
        "clientes",
        sa.Column("token_verificacion_hash", sa.String(length=64), nullable=True),
    )
    op.add_column(
        "clientes",
        sa.Column("token_verificacion_expira", sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("clientes", "token_verificacion_expira")
    op.drop_column("clientes", "token_verificacion_hash")
    op.drop_column("clientes", "email_verificado")
