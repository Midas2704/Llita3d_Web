"""Seed: 9 roles y usuario SUPERADMIN inicial

Revision ID: 0002
Revises: 0001
Create Date: 2026-12-17

"""
import os
import uuid
from typing import Sequence, Union

import sqlalchemy as sa
from argon2 import PasswordHasher
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0002"
down_revision: Union[str, None] = "0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

ROLE_NAMES = (
    "SUPERADMIN",
    "COMERCIAL",
    "ATENCION_CLIENTE",
    "CRM",
    "PRODUCCION",
    "INVENTARIO",
    "FINANZAS",
    "LOGISTICA",
    "MARKETING",
)

ADMIN_EMAIL = "admin@llita3d.cl"


def upgrade() -> None:
    conn = op.get_bind()

    role_name_enum = postgresql.ENUM(*ROLE_NAMES, name="role_name", create_type=False)
    roles_table = sa.table(
        "roles",
        sa.column("id", postgresql.UUID(as_uuid=True)),
        sa.column("name", role_name_enum),
        sa.column("description", sa.String),
    )
    role_ids = {}
    for name in ROLE_NAMES:
        role_id = uuid.uuid4()
        role_ids[name] = role_id
        conn.execute(
            roles_table.insert().values(id=role_id, name=name, description=f"Rol {name}")
        )

    users_table = sa.table(
        "users",
        sa.column("id", postgresql.UUID(as_uuid=True)),
        sa.column("email", sa.String),
        sa.column("full_name", sa.String),
        sa.column("hashed_password", sa.String),
        sa.column("is_active", sa.Boolean),
    )
    admin_password = os.environ.get("SEED_ADMIN_PASSWORD", "change_me_on_first_login")
    admin_id = uuid.uuid4()
    conn.execute(
        users_table.insert().values(
            id=admin_id,
            email=ADMIN_EMAIL,
            full_name="Super Admin",
            hashed_password=PasswordHasher().hash(admin_password),
            is_active=True,
        )
    )

    user_roles_table = sa.table(
        "user_roles",
        sa.column("user_id", postgresql.UUID(as_uuid=True)),
        sa.column("role_id", postgresql.UUID(as_uuid=True)),
    )
    conn.execute(
        user_roles_table.insert().values(user_id=admin_id, role_id=role_ids["SUPERADMIN"])
    )


def downgrade() -> None:
    conn = op.get_bind()
    conn.execute(sa.text("DELETE FROM user_roles"))
    conn.execute(sa.text("DELETE FROM users WHERE email = :email"), {"email": ADMIN_EMAIL})
    conn.execute(sa.text("DELETE FROM roles"))
