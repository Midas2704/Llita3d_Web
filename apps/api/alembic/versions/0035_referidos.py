"""Programa de referidos (dominio CLI): cada cliente tiene un código único
(generado automáticamente al registrarse); si un nuevo cliente lo usa al
comprar, obtiene 5% de descuento y queda registrado como referido del dueño
del código. Agrega `codigo_referido`/`referido_por_id` a `clientes` y la
tabla `referidos_descuentos` (un registro por descuento aplicado, con el
pedido en que se aplicó).

Revision ID: 0035
Revises: 0034
Create Date: 2026-12-22

"""
import random
import string
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0035"
down_revision: Union[str, None] = "0034"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _codigo_aleatorio() -> str:
    sufijo = "".join(random.choices(string.ascii_uppercase + string.digits, k=6))
    return f"LLITA-{sufijo}"


def upgrade() -> None:
    op.add_column("clientes", sa.Column("codigo_referido", sa.String(length=20), nullable=True))
    op.add_column(
        "clientes",
        sa.Column("referido_por_id", postgresql.UUID(as_uuid=True), nullable=True),
    )
    op.create_foreign_key(
        "fk_clientes_referido_por_id", "clientes", "clientes", ["referido_por_id"], ["id"]
    )

    op.create_table(
        "referidos_descuentos",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("referidor_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("referido_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("pedido_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("descuento_pct", sa.Numeric(5, 4), nullable=False),
        sa.Column("aplicado_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["referidor_id"], ["clientes.id"]),
        sa.ForeignKeyConstraint(["referido_id"], ["clientes.id"]),
        sa.ForeignKeyConstraint(["pedido_id"], ["pedidos.id"]),
    )
    op.create_index("ix_referidos_descuentos_referidor_id", "referidos_descuentos", ["referidor_id"])
    op.create_index("ix_referidos_descuentos_referido_id", "referidos_descuentos", ["referido_id"])

    # Backfill: clientes creados antes de este cambio no tienen código, se
    # les genera uno acá para no dejar la columna vacía. Nunca se agrega una
    # restricción UNIQUE real de Postgres (algunas filas muy antiguas podrían
    # quedar en NULL si algo falla a mitad de camino); la unicidad para
    # clientes nuevos la garantiza el backend reintentando hasta encontrar un
    # código libre antes de guardarlo.
    connection = op.get_bind()
    filas = connection.execute(sa.text("SELECT id FROM clientes WHERE codigo_referido IS NULL")).fetchall()
    usados: set[str] = set()
    for (cliente_id,) in filas:
        codigo = _codigo_aleatorio()
        while codigo in usados:
            codigo = _codigo_aleatorio()
        usados.add(codigo)
        connection.execute(
            sa.text("UPDATE clientes SET codigo_referido = :codigo WHERE id = :id"),
            {"codigo": codigo, "id": cliente_id},
        )

    op.create_index(
        "ix_clientes_codigo_referido", "clientes", ["codigo_referido"], unique=True
    )


def downgrade() -> None:
    op.drop_index("ix_clientes_codigo_referido", table_name="clientes")
    op.drop_index("ix_referidos_descuentos_referido_id", table_name="referidos_descuentos")
    op.drop_index("ix_referidos_descuentos_referidor_id", table_name="referidos_descuentos")
    op.drop_table("referidos_descuentos")
    op.drop_constraint("fk_clientes_referido_por_id", "clientes", type_="foreignkey")
    op.drop_column("clientes", "referido_por_id")
    op.drop_column("clientes", "codigo_referido")
