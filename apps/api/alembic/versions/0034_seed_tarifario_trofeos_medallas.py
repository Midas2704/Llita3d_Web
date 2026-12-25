"""Siembra el tarifario público de trofeos y medallas personalizadas

Precios dados por Jefa (flyers de trofeos tipo La Bestia y medallas). "Con
logo" en trofeos = logo Llita.3D grabado en la placa; en medallas = logo
Llita.3D en el recurso/modelo de la medalla.

Revision ID: 0034
Revises: 0033
Create Date: 2026-12-21

"""
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0034"
down_revision: Union[str, None] = "0033"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

TARIFAS_BASE_TABLE = sa.table(
    "tarifas_base",
    sa.column("id", postgresql.UUID(as_uuid=True)),
    sa.column("categoria", sa.String),
    sa.column("descripcion", sa.Text),
    sa.column("precio_min", sa.Numeric),
    sa.column("precio_max", sa.Numeric),
    sa.column("cantidad_min", sa.Integer),
    sa.column("cantidad_max", sa.Integer),
    sa.column("unidad", sa.String),
    sa.column("condicion", sa.Text),
    sa.column("activa", sa.Boolean),
    sa.column("orden", sa.Integer),
)

CONDICION_TROFEOS = "Valores para diseños simples tipo La Bestia. Diseños más complejos se cotizan aparte."
CONDICION_MEDALLAS = (
    "Precios por unidad, diseños simples (hasta 4 colores). Diseños más complejos se cotizan aparte."
)

TROFEOS = [
    ("20 cm — sin logo", 18000),
    ("20 cm — con logo Llita.3D grabado en la placa", 15000),
    ("25 cm — sin logo", 21000),
    ("25 cm — con logo Llita.3D grabado en la placa", 18000),
    ("30 cm — sin logo", 26000),
    ("30 cm — con logo Llita.3D grabado en la placa", 23000),
]

MEDALLAS = [
    (1, 21, "sin logo", 2500),
    (1, 21, "con logo Llita.3D en el modelo de la medalla", 2300),
    (22, 51, "sin logo", 2300),
    (22, 51, "con logo Llita.3D en el modelo de la medalla", 2100),
    (52, None, "sin logo", 2100),
    (52, None, "con logo Llita.3D en el modelo de la medalla", 1900),
]


def _filas() -> list[dict]:
    import uuid

    filas = []
    orden = 0
    for descripcion, precio in TROFEOS:
        filas.append(
            {
                "id": uuid.uuid4(),
                "categoria": "Trofeos personalizados",
                "descripcion": descripcion,
                "precio_min": precio,
                "precio_max": precio,
                "cantidad_min": None,
                "cantidad_max": None,
                "unidad": "unidad",
                "condicion": CONDICION_TROFEOS,
                "activa": True,
                "orden": orden,
            }
        )
        orden += 1

    for cantidad_min, cantidad_max, variante, precio in MEDALLAS:
        rango = f"{cantidad_min} – {cantidad_max}" if cantidad_max else f"+ {cantidad_min - 1}"
        filas.append(
            {
                "id": uuid.uuid4(),
                "categoria": "Medallas personalizadas",
                "descripcion": f"{rango} unidades — {variante}",
                "precio_min": precio,
                "precio_max": precio,
                "cantidad_min": cantidad_min,
                "cantidad_max": cantidad_max,
                "unidad": "unidad",
                "condicion": CONDICION_MEDALLAS,
                "activa": True,
                "orden": orden,
            }
        )
        orden += 1

    return filas


def upgrade() -> None:
    op.execute(
        TARIFAS_BASE_TABLE.delete().where(
            TARIFAS_BASE_TABLE.c.categoria.in_(["Trofeos personalizados", "Medallas personalizadas"])
        )
    )
    op.bulk_insert(TARIFAS_BASE_TABLE, _filas())


def downgrade() -> None:
    op.execute(
        TARIFAS_BASE_TABLE.delete().where(
            TARIFAS_BASE_TABLE.c.categoria.in_(["Trofeos personalizados", "Medallas personalizadas"])
        )
    )
