"""Corrige el slug y nombre del producto "Llavero LFC" -> "Llavero NFC"
(typo en la migración 0019: la ruta pública quedó en /producto/llavero-lfc
en vez de /producto/llavero-nfc). El slug es la clave primaria de
productos_catalogo y no hay ninguna FK real hacia ella (cotizaciones y
submissions guardan el slug como texto suelto en JSONB, no como relación),
así que un UPDATE simple no deja nada huérfano. No se toca el producto de
"tienda" (productos_tienda.llavero-nfc-digital), que ya estaba bien
nombrado y es un producto distinto.

Revision ID: 0024
Revises: 0023
Create Date: 2026-12-20

"""
from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "0024"
down_revision: Union[str, None] = "0023"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

SLUG_ANTERIOR = "llavero-lfc"
SLUG_NUEVO = "llavero-nfc"


def upgrade() -> None:
    conexion = op.get_bind()
    # Solo si el slug viejo existe y el nuevo todavía no (evita chocar con
    # la PK si ya se corrigió a mano antes de correr esta migración).
    existe_nuevo = conexion.execute(
        sa.text("SELECT 1 FROM productos_catalogo WHERE slug = :slug"), {"slug": SLUG_NUEVO}
    ).first()
    if existe_nuevo is None:
        conexion.execute(
            sa.text(
                "UPDATE productos_catalogo SET slug = :nuevo, "
                "nombre = REPLACE(nombre, 'LFC', 'NFC') "
                "WHERE slug = :anterior"
            ),
            {"nuevo": SLUG_NUEVO, "anterior": SLUG_ANTERIOR},
        )


def downgrade() -> None:
    conexion = op.get_bind()
    existe_anterior = conexion.execute(
        sa.text("SELECT 1 FROM productos_catalogo WHERE slug = :slug"), {"slug": SLUG_ANTERIOR}
    ).first()
    if existe_anterior is None:
        conexion.execute(
            sa.text(
                "UPDATE productos_catalogo SET slug = :anterior, "
                "nombre = REPLACE(nombre, 'NFC', 'LFC') "
                "WHERE slug = :nuevo"
            ),
            {"anterior": SLUG_ANTERIOR, "nuevo": SLUG_NUEVO},
        )
