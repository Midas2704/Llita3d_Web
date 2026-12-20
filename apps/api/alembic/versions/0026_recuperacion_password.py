"""Tabla tokens_recuperacion_password para el flujo "olvidé mi contraseña"
de clientes (dominio CLI). Guarda el hash SHA-256 del token, nunca el
token en texto plano.

Revision ID: 0026
Revises: 0025
Create Date: 2026-12-20

"""
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0026"
down_revision: Union[str, None] = "0025"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "tokens_recuperacion_password",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("cliente_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("clientes.id"), nullable=False),
        sa.Column("token_hash", sa.String(length=64), nullable=False),
        sa.Column("creado_en", sa.DateTime(timezone=True), nullable=False),
        sa.Column("expira_en", sa.DateTime(timezone=True), nullable=False),
        sa.Column("usado_en", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index(
        "ix_tokens_recuperacion_password_token_hash",
        "tokens_recuperacion_password",
        ["token_hash"],
        unique=True,
    )
    op.create_index(
        "ix_tokens_recuperacion_password_cliente_id",
        "tokens_recuperacion_password",
        ["cliente_id"],
    )


def downgrade() -> None:
    op.drop_index("ix_tokens_recuperacion_password_cliente_id", table_name="tokens_recuperacion_password")
    op.drop_index("ix_tokens_recuperacion_password_token_hash", table_name="tokens_recuperacion_password")
    op.drop_table("tokens_recuperacion_password")
