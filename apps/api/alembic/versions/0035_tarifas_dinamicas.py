"""Tarifas dinámicas: recargo por plazo corto, carga de la semana y fechas festivas

Dominio COM. Jefa pidió tarifas más dinámicas: recargo automático si el
cliente pide entrega en pocos días (último minuto), si la semana de entrega
ya tiene mucha carga agendada (cantidad de piezas, considerando que trofeos
pesan más que medallas), o si la entrega cae en una fecha festiva (Navidad,
Fiestas Patrias, Día de la Madre).

Revision ID: 0035
Revises: 0034
Create Date: 2026-12-23

"""
import uuid
from datetime import date
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0035"
down_revision: Union[str, None] = "0034"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    tipo_tarifa_dinamica = postgresql.ENUM(
        "PLAZO_ENTREGA", "CAPACIDAD_SEMANA", "FECHA_FESTIVA", name="tipo_tarifa_dinamica"
    )

    op.create_table(
        "tarifas_dinamicas",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("nombre", sa.String(120), nullable=False),
        sa.Column("tipo", tipo_tarifa_dinamica, nullable=False),
        sa.Column("activo", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("recargo_pct", sa.Numeric(5, 2), nullable=False),
        sa.Column("dias_maximo", sa.Integer(), nullable=True),
        sa.Column("piezas_minimo", sa.Integer(), nullable=True),
        sa.Column("fecha_inicio", sa.Date(), nullable=True),
        sa.Column("fecha_fin", sa.Date(), nullable=True),
        sa.Column("aplica_a_tienda", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("aplica_a_cotizador", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_tarifas_dinamicas_tipo", "tarifas_dinamicas", ["tipo"])

    op.add_column("pedidos", sa.Column("fecha_entrega_deseada", sa.Date(), nullable=True))
    op.add_column("pedidos", sa.Column("recargo_dinamico_pct", sa.Numeric(5, 2), nullable=True))
    op.add_column("pedidos", sa.Column("recargo_dinamico_detalle", sa.Text(), nullable=True))

    tarifas_dinamicas_table = sa.table(
        "tarifas_dinamicas",
        sa.column("id", postgresql.UUID(as_uuid=True)),
        sa.column("nombre", sa.String),
        sa.column("tipo", tipo_tarifa_dinamica),
        sa.column("activo", sa.Boolean),
        sa.column("recargo_pct", sa.Numeric),
        sa.column("dias_maximo", sa.Integer),
        sa.column("piezas_minimo", sa.Integer),
        sa.column("fecha_inicio", sa.Date),
        sa.column("fecha_fin", sa.Date),
        sa.column("aplica_a_tienda", sa.Boolean),
        sa.column("aplica_a_cotizador", sa.Boolean),
    )

    filas = [
        {
            "id": uuid.uuid4(),
            "nombre": "Último minuto (2 días o menos)",
            "tipo": "PLAZO_ENTREGA",
            "activo": True,
            "recargo_pct": 25.0,
            "dias_maximo": 2,
            "piezas_minimo": None,
            "fecha_inicio": None,
            "fecha_fin": None,
            "aplica_a_tienda": True,
            "aplica_a_cotizador": True,
        },
        {
            "id": uuid.uuid4(),
            "nombre": "Plazo corto (5 días o menos)",
            "tipo": "PLAZO_ENTREGA",
            "activo": True,
            "recargo_pct": 10.0,
            "dias_maximo": 5,
            "piezas_minimo": None,
            "fecha_inicio": None,
            "fecha_fin": None,
            "aplica_a_tienda": True,
            "aplica_a_cotizador": True,
        },
        {
            "id": uuid.uuid4(),
            "nombre": "Semana con alta demanda (40 piezas o más)",
            "tipo": "CAPACIDAD_SEMANA",
            "activo": True,
            "recargo_pct": 15.0,
            "dias_maximo": None,
            "piezas_minimo": 40,
            "fecha_inicio": None,
            "fecha_fin": None,
            "aplica_a_tienda": False,
            "aplica_a_cotizador": True,
        },
        {
            "id": uuid.uuid4(),
            "nombre": "Navidad",
            "tipo": "FECHA_FESTIVA",
            "activo": True,
            "recargo_pct": 20.0,
            "dias_maximo": None,
            "piezas_minimo": None,
            "fecha_inicio": date(2027, 12, 20),
            "fecha_fin": date(2027, 12, 24),
            "aplica_a_tienda": True,
            "aplica_a_cotizador": True,
        },
        {
            "id": uuid.uuid4(),
            "nombre": "Fiestas Patrias",
            "tipo": "FECHA_FESTIVA",
            "activo": True,
            "recargo_pct": 15.0,
            "dias_maximo": None,
            "piezas_minimo": None,
            "fecha_inicio": date(2027, 9, 15),
            "fecha_fin": date(2027, 9, 18),
            "aplica_a_tienda": True,
            "aplica_a_cotizador": True,
        },
        {
            "id": uuid.uuid4(),
            "nombre": "Día de la Madre",
            "tipo": "FECHA_FESTIVA",
            "activo": True,
            "recargo_pct": 15.0,
            "dias_maximo": None,
            "piezas_minimo": None,
            "fecha_inicio": date(2028, 5, 8),
            "fecha_fin": date(2028, 5, 11),
            "aplica_a_tienda": True,
            "aplica_a_cotizador": True,
        },
    ]
    op.bulk_insert(tarifas_dinamicas_table, filas)


def downgrade() -> None:
    op.drop_column("pedidos", "recargo_dinamico_detalle")
    op.drop_column("pedidos", "recargo_dinamico_pct")
    op.drop_column("pedidos", "fecha_entrega_deseada")
    op.drop_index("ix_tarifas_dinamicas_tipo", table_name="tarifas_dinamicas")
    op.drop_table("tarifas_dinamicas")
    postgresql.ENUM(name="tipo_tarifa_dinamica").drop(op.get_bind())
