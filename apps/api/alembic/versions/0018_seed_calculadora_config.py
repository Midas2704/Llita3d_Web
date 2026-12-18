"""Seed: configuración por defecto de la calculadora de precio

Revision ID: 0018
Revises: 0017
Create Date: 2026-12-18

Las tablas de configuraciones_precio_material y parametros_calculadora
(migración 0005) se crearon vacías; el endpoint GET /calculadora/config las
sembraba "al vuelo" en la primera consulta, pero dos solicitudes concurrentes
a una base de datos recién creada pueden chocar (ambas ven la tabla vacía e
intentan insertar la misma fila), lo que devuelve un 500 y rompe
/admin/calculadora en producción con "No pudimos cargar la configuración de
costos.". Se agrega el seed aquí, vía migración, para no depender de esa
carrera, usando los mismos valores por defecto que
apps/api/app/api/v1/calculadora.py.
"""
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0018"
down_revision: Union[str, None] = "0017"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

PRECIOS_GRAMO_POR_DEFECTO = {
    "PLA": 9,
    "PETG": 11,
    "TPU": 14,
    "ABS": 10,
    "OTRO": 10,
}
PARAMETROS_POR_DEFECTO = {
    "costo_hora_maquina_clp": 300,
    "costo_kwh_clp": 150,
    "potencia_maquina_kw": 0.15,
    "overhead_pct": 40,
}


def upgrade() -> None:
    conn = op.get_bind()

    material_enum = postgresql.ENUM(
        "PLA", "PETG", "TPU", "ABS", "OTRO", name="material_impresion", create_type=False
    )
    materiales_table = sa.table(
        "configuraciones_precio_material",
        sa.column("material", material_enum),
        sa.column("precio_gramo_clp", sa.Numeric(10, 2)),
    )
    for material, precio in PRECIOS_GRAMO_POR_DEFECTO.items():
        stmt = (
            postgresql.insert(materiales_table)
            .values(material=material, precio_gramo_clp=precio)
            .on_conflict_do_nothing(index_elements=["material"])
        )
        conn.execute(stmt)

    parametros_table = sa.table(
        "parametros_calculadora",
        sa.column("id", sa.String(20)),
        sa.column("costo_hora_maquina_clp", sa.Numeric(10, 2)),
        sa.column("costo_kwh_clp", sa.Numeric(10, 2)),
        sa.column("potencia_maquina_kw", sa.Numeric(6, 3)),
        sa.column("overhead_pct", sa.Numeric(5, 2)),
    )
    stmt = (
        postgresql.insert(parametros_table)
        .values(id="global", **PARAMETROS_POR_DEFECTO)
        .on_conflict_do_nothing(index_elements=["id"])
    )
    conn.execute(stmt)


def downgrade() -> None:
    conn = op.get_bind()
    conn.execute(sa.text("DELETE FROM parametros_calculadora WHERE id = 'global'"))
    conn.execute(
        sa.text(
            "DELETE FROM configuraciones_precio_material WHERE material IN "
            "('PLA', 'PETG', 'TPU', 'ABS', 'OTRO')"
        )
    )
