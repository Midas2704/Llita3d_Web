"""Catálogo de productos y tienda de compra inmediata (dominio COM)

Revision ID: 0008
Revises: 0007
Create Date: 2026-12-18

"""
from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "0008"
down_revision: Union[str, None] = "0007"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# Semilla del catálogo público (antes apps/web/data/productos.ts), para no
# perder el contenido actual del sitio al migrar de archivo local a Postgres.
PRODUCTOS_SEMILLA = [
    {
        "slug": "medalla-circular-deportiva",
        "nombre": "Medalla circular deportiva",
        "categoria_slug": "medallas",
        "descripcion": "Medalla circular en PLA/PETG con grabado de logo o texto, ideal para maratones y torneos.",  # noqa: E501
        "especificaciones": ["Diámetro 6-8 cm", "Espesor 4-5 mm", "Incluye cinta"],
        "personalizacion": ["Logo o texto grabado", "Diseño a doble cara", "Numeración individual"],
        "colores": ["Dorado", "Plateado", "Bronce", "Multicolor"],
        "precio_desde": 1500,
        "descuento_volumen": "Desde 50 unidades: 10% dto. Desde 100 unidades: 18% dto.",
        "plazo_estimado": "5-8 días hábiles",
        "imagenes": ["medalla-1", "medalla-2"],
    },
    {
        "slug": "trofeo-copa-personalizada",
        "nombre": "Trofeo copa personalizada",
        "categoria_slug": "trofeos",
        "descripcion": "Trofeo tipo copa con base grabada, diseño exclusivo para tu evento o empresa.",
        "especificaciones": ["Alto 15-30 cm", "Base de madera o PLA", "Placa grabable"],
        "personalizacion": ["Forma de copa o figura libre", "Placa con texto", "Color a elección"],
        "colores": ["Dorado", "Plateado", "Negro mate", "Natural"],
        "precio_desde": 8000,
        "descuento_volumen": "Desde 10 unidades: 8% dto.",
        "plazo_estimado": "7-10 días hábiles",
        "imagenes": ["trofeo-1", "trofeo-2"],
    },
    {
        "slug": "llavero-logo-empresa",
        "nombre": "Llavero con logo de empresa",
        "categoria_slug": "llaveros-tradicionales",
        "descripcion": "Llavero resistente con el logo de tu marca, perfecto para regalos corporativos.",
        "especificaciones": ["Tamaño 4-6 cm", "Argolla incluida", "Múltiples colores en una pieza"],
        "personalizacion": ["Logo o silueta personalizada", "Texto grabado"],
        "colores": ["Negro", "Blanco", "Rojo", "Azul", "A elección"],
        "precio_desde": 1200,
        "descuento_volumen": "Desde 50 unidades: 15% dto.",
        "plazo_estimado": "3-5 días hábiles",
        "imagenes": ["llavero-1"],
    },
    {
        "slug": "llavero-nfc-digital",
        "nombre": "Llavero NFC digital",
        "categoria_slug": "llaveros-nfc",
        "descripcion": "Llavero con chip NFC programable para compartir contacto, Instagram o menú digital con un toque.",  # noqa: E501
        "especificaciones": ["Chip NFC reprogramable", "Tamaño 4-5 cm", "Resistente al uso diario"],
        "personalizacion": ["Diseño exterior a medida", "Programación del enlace incluida"],
        "colores": ["Negro", "Blanco", "Transparente"],
        "precio_desde": 4500,
        "descuento_volumen": "Desde 20 unidades: 10% dto.",
        "plazo_estimado": "5-7 días hábiles",
        "imagenes": ["llavero-nfc-1"],
    },
    {
        "slug": "pin-metalico-personalizado",
        "nombre": "Pin personalizado",
        "categoria_slug": "pins",
        "descripcion": "Pin pequeño y liviano, ideal para eventos, uniformes y merchandising.",
        "especificaciones": ["Tamaño 2-4 cm", "Broche de mariposa incluido"],
        "personalizacion": ["Forma y color a medida", "Logo o ilustración propia"],
        "colores": ["A elección"],
        "precio_desde": 900,
        "descuento_volumen": "Desde 100 unidades: 20% dto.",
        "plazo_estimado": "4-6 días hábiles",
        "imagenes": ["pin-1"],
    },
    {
        "slug": "posavasos-set-x4",
        "nombre": "Set de posavasos x4",
        "categoria_slug": "posavasos",
        "descripcion": "Set de 4 posavasos personalizados, ideales para el hogar o como regalo.",
        "especificaciones": ["Diámetro 10 cm", "Set de 4 unidades"],
        "personalizacion": ["Diseño individual por posavasos", "Texto o imagen"],
        "colores": ["A elección por unidad"],
        "precio_desde": 6000,
        "descuento_volumen": "Desde 10 sets: 10% dto.",
        "plazo_estimado": "4-6 días hábiles",
        "imagenes": ["posavasos-1"],
    },
    {
        "slug": "soporte-celular-escritorio",
        "nombre": "Soporte de escritorio para celular",
        "categoria_slug": "soportes-celulares",
        "descripcion": "Soporte estable para celular, personalizable con logo o diseño.",
        "especificaciones": ["Compatible con la mayoría de celulares", "Base antideslizante"],
        "personalizacion": ["Color a elección", "Grabado de logo o nombre"],
        "colores": ["Negro", "Blanco", "A elección"],
        "precio_desde": 3500,
        "descuento_volumen": "Desde 20 unidades: 12% dto.",
        "plazo_estimado": "4-6 días hábiles",
        "imagenes": ["soporte-1"],
    },
    {
        "slug": "pack-corporativo-merchandising",
        "nombre": "Pack corporativo de merchandising",
        "categoria_slug": "corporativos",
        "descripcion": "Pack de productos personalizados con la identidad de tu marca para eventos y regalos corporativos.",  # noqa: E501
        "especificaciones": ["Combinación de productos a elección", "Empaque incluido"],
        "personalizacion": ["Logo corporativo", "Combinación de productos del catálogo"],
        "colores": ["Según paleta de marca"],
        "precio_desde": 15000,
        "descuento_volumen": "Cotización por volumen según cantidad de empresas/eventos.",
        "plazo_estimado": "A definir según alcance",
        "imagenes": ["corporativo-1"],
    },
    {
        "slug": "proyecto-personalizado",
        "nombre": "Proyecto personalizado",
        "categoria_slug": "personalizados",
        "descripcion": "¿Tienes una idea distinta a nuestro catálogo? Cuéntanos tu proyecto y te enviamos una cotización a medida.",  # noqa: E501
        "especificaciones": ["Depende del proyecto"],
        "personalizacion": ["Totalmente a medida"],
        "colores": ["A definir"],
        "precio_desde": 0,
        "descuento_volumen": "A definir según proyecto.",
        "plazo_estimado": "A definir según proyecto",
        "imagenes": ["personalizado-1"],
    },
]


def upgrade() -> None:
    productos_catalogo = op.create_table(
        "productos_catalogo",
        sa.Column("slug", sa.String(160), primary_key=True),
        sa.Column("nombre", sa.String(200), nullable=False),
        sa.Column("categoria_slug", sa.String(80), nullable=False),
        sa.Column("descripcion", sa.Text(), nullable=False, server_default=""),
        sa.Column("especificaciones", sa.ARRAY(sa.String()), nullable=False),
        sa.Column("personalizacion", sa.ARRAY(sa.String()), nullable=False),
        sa.Column("colores", sa.ARRAY(sa.String()), nullable=False),
        sa.Column("precio_desde", sa.Integer(), nullable=False),
        sa.Column("descuento_volumen", sa.String(300), nullable=False, server_default=""),
        sa.Column("plazo_estimado", sa.String(100), nullable=False, server_default=""),
        sa.Column("imagenes", sa.ARRAY(sa.String()), nullable=False),
        sa.Column("creado_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("actualizado_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_productos_catalogo_categoria_slug", "productos_catalogo", ["categoria_slug"])
    op.bulk_insert(productos_catalogo, PRODUCTOS_SEMILLA)

    op.create_table(
        "productos_tienda",
        sa.Column("id", sa.String(40), primary_key=True),
        sa.Column("nombre", sa.String(200), nullable=False),
        sa.Column("descripcion", sa.Text(), nullable=False, server_default=""),
        sa.Column("categoria_slug", sa.String(80), nullable=False),
        sa.Column("precio", sa.Integer(), nullable=False),
        sa.Column("estado", sa.String(20), nullable=False, server_default="DISPONIBLE"),
        sa.Column("stock", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("imagen", sa.String(500), nullable=True),
        sa.Column("creado_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_productos_tienda_categoria_slug", "productos_tienda", ["categoria_slug"])


def downgrade() -> None:
    op.drop_index("ix_productos_tienda_categoria_slug", table_name="productos_tienda")
    op.drop_table("productos_tienda")
    op.drop_index("ix_productos_catalogo_categoria_slug", table_name="productos_catalogo")
    op.drop_table("productos_catalogo")
