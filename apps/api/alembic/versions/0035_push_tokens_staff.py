"""Tokens de notificaciones push (Expo) de staff logueado en la app móvil
(apps/mobile/). Tabla nueva `push_tokens_staff`: un usuario puede tener más
de un token (varios dispositivos); se desactivan en vez de borrarse cuando
Expo marca el dispositivo como no registrado.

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
        "push_tokens_staff",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("staff_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("token", sa.String(length=255), nullable=False, unique=True),
        sa.Column("plataforma", sa.String(length=20), nullable=False, server_default="android"),
        sa.Column("activo", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("creado_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_push_tokens_staff_staff_id", "push_tokens_staff", ["staff_id"])


def downgrade() -> None:
    op.drop_index("ix_push_tokens_staff_staff_id", table_name="push_tokens_staff")
    op.drop_table("push_tokens_staff")
