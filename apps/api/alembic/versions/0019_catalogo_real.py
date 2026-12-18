"""Reemplaza el catálogo de ejemplo por los productos reales de Llita.3D

Dictado por Jefa: 14 productos agrupados en 8 categorías (medallas, trofeos,
llaveros, pins, posavasos, escritorio, packs, proyectos). Sin fotos por ahora
(usan el placeholder, igual que antes); precio_desde queda en 0 hasta que
Jefa defina los precios.

Revision ID: 0019
Revises: 0018
Create Date: 2026-12-18

"""
from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "0019"
down_revision: Union[str, None] = "0018"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

PRODUCTOS_CATALOGO_TABLE = sa.table(
    "productos_catalogo",
    sa.column("slug", sa.String),
    sa.column("nombre", sa.String),
    sa.column("categoria_slug", sa.String),
    sa.column("descripcion", sa.Text),
    sa.column("especificaciones", sa.ARRAY(sa.String)),
    sa.column("personalizacion", sa.ARRAY(sa.String)),
    sa.column("colores", sa.ARRAY(sa.String)),
    sa.column("precio_desde", sa.Integer),
    sa.column("descuento_volumen", sa.String),
    sa.column("plazo_estimado", sa.String),
    sa.column("imagenes", sa.ARRAY(sa.String)),
)

PRODUCTOS_REALES = [
    {
        "slug": "medalla-simple",
        "nombre": "Medalla Simple",
        "categoria_slug": "medallas",
        "descripcion": "Medalla personalizada en PLA, 8 cm de diámetro y 0,5 cm de grosor.",
        "especificaciones": ["Diámetro 8 cm", "Grosor 0,5 cm", "PLA"],
        "personalizacion": ["Diseño a pedido"],
        "colores": ["4 colores a elección"],
        "precio_desde": 0,
        "descuento_volumen": "",
        "plazo_estimado": "",
        "imagenes": ["medalla-simple-1"],
    },
    {
        "slug": "medalla-plus",
        "nombre": "Medalla Plus",
        "categoria_slug": "medallas",
        "descripcion": "Medalla personalizada de mayor tamaño, 10 cm de diámetro, en PLA.",
        "especificaciones": ["Diámetro 10 cm", "PLA"],
        "personalizacion": ["Diseño a pedido"],
        "colores": ["5 colores a elección"],
        "precio_desde": 0,
        "descuento_volumen": "",
        "plazo_estimado": "",
        "imagenes": ["medalla-plus-1"],
    },
    {
        "slug": "trofeo-simple",
        "nombre": "Trofeo Simple",
        "categoria_slug": "trofeos",
        "descripcion": "Trofeo con estampa básica, desde 15 cm de alto.",
        "especificaciones": ["Desde 15 cm de alto"],
        "personalizacion": ["Estampa a pedido"],
        "colores": ["A elección"],
        "precio_desde": 0,
        "descuento_volumen": "",
        "plazo_estimado": "",
        "imagenes": ["trofeo-simple-1"],
    },
    {
        "slug": "trofeo-copa",
        "nombre": "Trofeo Copa",
        "categoria_slug": "trofeos",
        "descripcion": "Trofeo en forma de copa, personalizado.",
        "especificaciones": ["Forma de copa"],
        "personalizacion": ["Diseño a pedido"],
        "colores": ["A elección"],
        "precio_desde": 0,
        "descuento_volumen": "",
        "plazo_estimado": "",
        "imagenes": ["trofeo-copa-1"],
    },
    {
        "slug": "trofeo-plus",
        "nombre": "Trofeo Plus",
        "categoria_slug": "trofeos",
        "descripcion": "Figura elaborada y totalmente personalizada según lo que necesites.",
        "especificaciones": ["Figura elaborada a medida"],
        "personalizacion": ["Diseño totalmente a medida"],
        "colores": ["A elección"],
        "precio_desde": 0,
        "descuento_volumen": "",
        "plazo_estimado": "",
        "imagenes": ["trofeo-plus-1"],
    },
    {
        "slug": "llavero-lfc",
        "nombre": "Llavero LFC",
        "categoria_slug": "llaveros",
        "descripcion": "Llavero con el logo de tu empresa.",
        "especificaciones": ["Incluye argolla"],
        "personalizacion": ["Logo de tu empresa"],
        "colores": ["A elección"],
        "precio_desde": 0,
        "descuento_volumen": "",
        "plazo_estimado": "",
        "imagenes": ["llavero-lfc-1"],
    },
    {
        "slug": "llavero-personalizado-fc",
        "nombre": "Llavero Personalizado FC",
        "categoria_slug": "llaveros",
        "descripcion": "Llavero de diseño libre, para público general.",
        "especificaciones": ["Incluye argolla"],
        "personalizacion": ["Diseño libre"],
        "colores": ["A elección"],
        "precio_desde": 0,
        "descuento_volumen": "",
        "plazo_estimado": "",
        "imagenes": ["llavero-personalizado-fc-1"],
    },
    {
        "slug": "pin-personalizado",
        "nombre": "Pin Personalizado",
        "categoria_slug": "pins",
        "descripcion": "Pin personalizado para eventos, uniformes y merchandising.",
        "especificaciones": ["Broche de mariposa incluido"],
        "personalizacion": ["Forma y diseño a medida"],
        "colores": ["A elección"],
        "precio_desde": 0,
        "descuento_volumen": "",
        "plazo_estimado": "",
        "imagenes": ["pin-personalizado-1"],
    },
    {
        "slug": "set-posavasos-x4",
        "nombre": "Set Posavasos x4",
        "categoria_slug": "posavasos",
        "descripcion": "Set de 4 posavasos personalizados.",
        "especificaciones": ["Set de 4 unidades"],
        "personalizacion": ["Diseño a pedido"],
        "colores": ["A elección"],
        "precio_desde": 0,
        "descuento_volumen": "",
        "plazo_estimado": "",
        "imagenes": ["set-posavasos-x4-1"],
    },
    {
        "slug": "set-posavasos-x6",
        "nombre": "Set Posavasos x6",
        "categoria_slug": "posavasos",
        "descripcion": "Set de 6 posavasos personalizados.",
        "especificaciones": ["Set de 6 unidades"],
        "personalizacion": ["Diseño a pedido"],
        "colores": ["A elección"],
        "precio_desde": 0,
        "descuento_volumen": "",
        "plazo_estimado": "",
        "imagenes": ["set-posavasos-x6-1"],
    },
    {
        "slug": "soporte-escritorio-celular",
        "nombre": "Soporte Escritorio Celular",
        "categoria_slug": "escritorio",
        "descripcion": "Soporte de escritorio para celular, personalizable.",
        "especificaciones": ["Base antideslizante"],
        "personalizacion": ["Color a elección", "Grabado de logo o nombre"],
        "colores": ["A elección"],
        "precio_desde": 0,
        "descuento_volumen": "",
        "plazo_estimado": "",
        "imagenes": ["soporte-escritorio-celular-1"],
    },
    {
        "slug": "pack-corporativo-merchandising",
        "nombre": "Pack Corporativo Merchandising",
        "categoria_slug": "packs",
        "descripcion": "Pack corporativo que incluye varios artículos personalizados con tu marca.",
        "especificaciones": ["Combinación de varios artículos"],
        "personalizacion": ["Logo corporativo"],
        "colores": ["Según paleta de marca"],
        "precio_desde": 0,
        "descuento_volumen": "",
        "plazo_estimado": "",
        "imagenes": ["pack-corporativo-merchandising-1"],
    },
    {
        "slug": "pack-fidgets",
        "nombre": "Pack Fidgets",
        "categoria_slug": "packs",
        "descripcion": "Pack de fidgets: spinners, cubos infinitos y juguetes sensoriales imprimibles.",
        "especificaciones": ["Incluye spinners, cubos infinitos y otros fidgets"],
        "personalizacion": ["Colores a elección"],
        "colores": ["A elección"],
        "precio_desde": 0,
        "descuento_volumen": "",
        "plazo_estimado": "",
        "imagenes": ["pack-fidgets-1"],
    },
    {
        "slug": "proyecto-personalizado",
        "nombre": "Proyecto Personalizado",
        "categoria_slug": "proyectos",
        "descripcion": "Diseño a medida según las especificaciones del cliente.",
        "especificaciones": ["Depende del proyecto"],
        "personalizacion": ["Totalmente a medida"],
        "colores": ["A definir"],
        "precio_desde": 0,
        "descuento_volumen": "",
        "plazo_estimado": "A definir según proyecto",
        "imagenes": ["proyecto-personalizado-1"],
    },
]


def upgrade() -> None:
    op.execute(PRODUCTOS_CATALOGO_TABLE.delete())
    op.bulk_insert(PRODUCTOS_CATALOGO_TABLE, PRODUCTOS_REALES)


def downgrade() -> None:
    # No se restauran los productos de ejemplo anteriores: son datos de prueba
    # ya reemplazados a pedido de Jefa.
    op.execute(PRODUCTOS_CATALOGO_TABLE.delete())
