"""Tabla articulos_blog: contenido SEO tipo blog/guías, con 3 artículos iniciales

Revision ID: 0036
Revises: 0035
Create Date: 2026-12-22

"""
import uuid
from datetime import datetime, timezone
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0036"
down_revision: Union[str, None] = "0035"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


ARTICULO_PLA_PETG = """## ¿Qué diferencia hay entre PLA y PETG?

Son los dos materiales más usados en impresión 3D FDM, y cada uno tiene su lugar.

**PLA**: más fácil de imprimir, con mejor terminación superficial y mayor rigidez. Ideal para
piezas decorativas, medallas, trofeos, llaveros y prototipos que no estarán expuestos al sol ni
a altas temperaturas (se ablanda sobre los 55-60°C, así que no lo dejes en el auto en verano).

**PETG**: más flexible y resistente al impacto, y tolera mejor el calor y la humedad. Es la
opción si la pieza va a estar a la intemperie, en el baño o la cocina, o si necesita algo de
flexibilidad sin quebrarse.

**TPU**: el más flexible de los tres (tipo goma), para piezas que necesitan doblarse o
amortiguar, como fundas o soportes antivibración.

### ¿Cuál elegir?

- Piezas decorativas, regalos, medallas y trofeos → PLA.
- Piezas de uso exterior o que reciben calor/humedad → PETG.
- Piezas que necesitan flexibilidad → TPU.

Si no estás segura, puedes usar nuestro [selector de material interactivo](/impresion-3d) o
simplemente contarnos para qué es la pieza al [cotizar](/cotizar).
"""

ARTICULO_COSTO = """## ¿Cuánto cuesta imprimir en 3D en Chile?

El precio de una pieza impresa en 3D depende de varios factores, no solo del tamaño:

- **Cantidad de material** (gramos de filamento usado, según el volumen y el relleno de la pieza).
- **Tiempo de impresión** (piezas más detalladas o grandes demoran más, y el tiempo de máquina
  también se cobra).
- **Complejidad del diseño** (soportes, piezas múltiples, postprocesado).
- **Cantidad de unidades**: pedidos más grandes tienen [descuento por volumen](/tarifas).

Como referencia, piezas pequeñas (llaveros, pines, medallas simples) suelen partir en unos pocos
miles de pesos, mientras que piezas grandes o con mucho detalle pueden costar más. No tenemos una
tarifa única porque cada pieza es distinta — por eso cotizamos cada solicitud.

### ¿Cómo cotizar?

Puedes [pedir una cotización](/cotizar) contándonos qué necesitas (foto o descripción), la
cantidad, y te respondemos con un precio y plazo estimado. También puedes revisar nuestro
[tarifario](/tarifas) para ver rangos de precio por categoría.
"""

ARTICULO_ARCHIVOS = """## ¿Qué archivos acepta Llita.3D?

Para cotizar o imprimir tu diseño, estos son los formatos que trabajamos:

- **STL**: el formato más común para impresión 3D, exportado desde casi cualquier software de
  modelado (Tinkercad, Fusion 360, Blender, etc).
- **OBJ**: también compatible, aunque STL es preferido.
- **3MF**: formato más moderno que incluye color/material, también lo aceptamos.

### ¿No tienes un archivo 3D?

No hay problema. Puedes mandarnos una **foto o descripción** de lo que necesitas al
[cotizar](/cotizar), y evaluamos si es posible diseñarlo o adaptarlo para imprimir. También
puedes elegir directamente algo de nuestro [catálogo](/catalogo) y personalizarlo.

### Límites a considerar

Imprimimos en impresoras Bambu Lab A1, con cama de hasta 256×256×256mm. Si tu pieza es más
grande, puede que la dividamos en partes para ensamblar después — coméntanoslo al cotizar.
"""


def upgrade() -> None:
    tabla = op.create_table(
        "articulos_blog",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("titulo", sa.String(200), nullable=False),
        sa.Column("slug", sa.String(200), nullable=False, unique=True),
        sa.Column("resumen", sa.String(300), nullable=False, server_default=""),
        sa.Column("contenido", sa.Text(), nullable=False, server_default=""),
        sa.Column("imagen_destacada", sa.Text(), nullable=False, server_default=""),
        sa.Column("publicado", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("orden", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    ahora = datetime.now(timezone.utc)
    op.bulk_insert(
        tabla,
        [
            {
                "id": uuid.uuid4(),
                "titulo": "PLA vs PETG: ¿cuál elegir para tu pieza?",
                "slug": "pla-vs-petg-cual-elegir",
                "resumen": "Las diferencias entre PLA, PETG y TPU, y cuál conviene según el uso de tu pieza.",
                "contenido": ARTICULO_PLA_PETG,
                "imagen_destacada": "",
                "publicado": True,
                "orden": 0,
                "created_at": ahora,
                "updated_at": ahora,
            },
            {
                "id": uuid.uuid4(),
                "titulo": "¿Cuánto cuesta imprimir en 3D en Chile?",
                "slug": "cuanto-cuesta-imprimir-en-3d-en-chile",
                "resumen": "Qué factores afectan el precio de una impresión 3D y cómo cotizar la tuya.",
                "contenido": ARTICULO_COSTO,
                "imagen_destacada": "",
                "publicado": True,
                "orden": 1,
                "created_at": ahora,
                "updated_at": ahora,
            },
            {
                "id": uuid.uuid4(),
                "titulo": "¿Qué archivos acepta Llita.3D?",
                "slug": "que-archivos-acepta-llita-3d",
                "resumen": "Formatos de archivo 3D que trabajamos (STL, OBJ, 3MF) y qué hacer si no "
                "tienes uno.",
                "contenido": ARTICULO_ARCHIVOS,
                "imagen_destacada": "",
                "publicado": True,
                "orden": 2,
                "created_at": ahora,
                "updated_at": ahora,
            },
        ],
    )


def downgrade() -> None:
    op.drop_table("articulos_blog")
