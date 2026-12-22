"""Corrige el dato ya guardado de "Medalla Simple" en producción, dañado
por un bug de guardado anterior a PR #52/#53: el formulario de
`/admin/catalogo` separaba especificaciones/personalización/colores por
coma en vez de por línea, así que una especificación con decimal en coma
como "Grosor 0,5 cm" quedaba partida en dos entradas del arreglo: "Grosor 0"
y "5 cm". El bug de guardado ya está arreglado en el código (ahora separa
por línea, ver apps/web/lib/especificaciones.ts), pero el dato que ya había
quedado partido en Postgres no se corrige solo.

Diagnosticado con un script de solo lectura (apps/api/scripts/
diagnosticar_especificaciones_decimales.py) corrido contra el catálogo real
en producción el 22 dic 2026: el único producto con el patrón "número suelto
al final" + "empieza con número" es medalla-simple, especificaciones =
["Diámetro 8 cm", "Grosor 0", "5 cm", "PLA"]. No se encontraron otros casos
sospechosos ni en personalización ni en colores, ni en otro producto.

Esta migración corrige únicamente ese caso puntual y verificado a mano (no
es una fusión automática genérica: el patrón detectado por el script nunca
se aplica solo, siempre queda para revisión humana antes de escribirse como
una migración como esta). Es idempotente: si el arreglo ya no tiene el
patrón esperado exacto, no hace nada.

Revision ID: 0035
Revises: 0034
Create Date: 2026-12-22

"""
from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "0035"
down_revision: Union[str, None] = "0034"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

SLUG = "medalla-simple"
ESPECIFICACIONES_DAÑADAS = ["Diámetro 8 cm", "Grosor 0", "5 cm", "PLA"]
ESPECIFICACIONES_CORREGIDAS = ["Diámetro 8 cm", "Grosor 0,5 cm", "PLA"]


def upgrade() -> None:
    conexion = op.get_bind()
    fila = conexion.execute(
        sa.text("SELECT especificaciones FROM productos_catalogo WHERE slug = :slug"),
        {"slug": SLUG},
    ).first()
    if fila is not None and list(fila[0]) == ESPECIFICACIONES_DAÑADAS:
        conexion.execute(
            sa.text("UPDATE productos_catalogo SET especificaciones = :valor WHERE slug = :slug"),
            {"valor": ESPECIFICACIONES_CORREGIDAS, "slug": SLUG},
        )


def downgrade() -> None:
    conexion = op.get_bind()
    fila = conexion.execute(
        sa.text("SELECT especificaciones FROM productos_catalogo WHERE slug = :slug"),
        {"slug": SLUG},
    ).first()
    if fila is not None and list(fila[0]) == ESPECIFICACIONES_CORREGIDAS:
        conexion.execute(
            sa.text("UPDATE productos_catalogo SET especificaciones = :valor WHERE slug = :slug"),
            {"valor": ESPECIFICACIONES_DAÑADAS, "slug": SLUG},
        )
