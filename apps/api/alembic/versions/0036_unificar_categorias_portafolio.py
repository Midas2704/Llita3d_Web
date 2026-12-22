"""Unifica categorías del portafolio (`trabajos_portafolio.categoria`, texto
libre) que son la misma categoría pero quedaron guardadas con distinta
grafía: mayúsculas/minúsculas distintas o espacios repetidos/al borde (ej.
"Proyectos Personalizados" vs "Proyectos personalizados"). Antes de esta
migración, `/portafolio` armaba un filtro por cada valor EXACTO de
`categoria` (ver apps/web/app/portafolio/FiltroPortafolio.tsx, `new Set`),
así que cada grafía distinta aparecía como un filtro aparte y solo mostraba
los trabajos con esa grafía exacta, no todos los de la categoría real.

Diagnosticado en producción el 22 dic 2026 contra `/portafolio/publico`:
"Proyectos personalizados" (7 trabajos) vs "Proyectos Personalizados" (1
trabajo) son el único caso real. "Medallas", "Medallas Simple" y "Medallas
Plus" son categorías con significado distinto y NO se tocan (no comparten
la misma clave normalizada).

Esta migración es genérica (no hardcodea el caso de arriba): agrupa por
clave normalizada (espacios recortados/colapsados, sin distinguir mayúsculas)
y, dentro de cada grupo con más de una grafía, reescribe todas las filas a
la grafía más usada (empate: la más antigua por `created_at`). Grupos con
una sola grafía no se tocan. Es idempotente: correrla de nuevo no cambia
nada porque ya no quedan grafías distintas dentro de un mismo grupo.

El código que crea/edita un trabajo (apps/api/app/api/v1/portafolio.py,
`_normalizar_categoria`) ya aplica esta misma normalización al guardar,
así que esta migración solo corrige lo que ya estaba guardado antes de ese
fix.

El downgrade es un no-op: no queda registro de qué grafía tenía cada fila
antes de unificarlas, así que no hay forma de deshacerlo sin perder
información (igual que otras migraciones de datos de este proyecto que no
tienen downgrade real, ej. 0017 `ALTER TYPE ... ADD VALUE`).

Revision ID: 0036
Revises: 0035
Create Date: 2026-12-22

"""
from collections import Counter
from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "0036"
down_revision: Union[str, None] = "0035"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _clave_normalizada(categoria: str) -> str:
    return " ".join(categoria.split()).lower()


def upgrade() -> None:
    conexion = op.get_bind()
    filas = conexion.execute(
        sa.text("SELECT id, categoria, created_at FROM trabajos_portafolio")
    ).all()

    grupos: dict[str, list[tuple]] = {}
    for fila in filas:
        grupos.setdefault(_clave_normalizada(fila.categoria), []).append(fila)

    for filas_grupo in grupos.values():
        grafias = {fila.categoria for fila in filas_grupo}
        if len(grafias) <= 1:
            continue

        conteo = Counter(fila.categoria for fila in filas_grupo)
        maximo = max(conteo.values())
        candidatas = [g for g, n in conteo.items() if n == maximo]
        if len(candidatas) == 1:
            canonica = candidatas[0]
        else:
            # Empate: la grafía usada por la fila más antigua.
            mas_antigua = min(filas_grupo, key=lambda f: f.created_at)
            canonica = mas_antigua.categoria

        for fila in filas_grupo:
            if fila.categoria != canonica:
                conexion.execute(
                    sa.text("UPDATE trabajos_portafolio SET categoria = :canonica WHERE id = :id"),
                    {"canonica": canonica, "id": fila.id},
                )


def downgrade() -> None:
    # No-op intencional: ver nota arriba, no hay forma de reconstruir la
    # grafía original de cada fila sin haberla guardado antes de unificar.
    pass
