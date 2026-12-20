"""Categorías administrables del catálogo (dominio COM)

Revision ID: 0029
Revises: 0028
Create Date: 2026-12-20

"""
from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "0029"
down_revision: Union[str, None] = "0028"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# Categorías reales ya en uso (antes hardcodeadas en apps/web/data/categorias.ts).
_CATEGORIAS_INICIALES = [
    ("medallas", "Medallas", "Medallas personalizadas para eventos deportivos y competencias."),
    ("trofeos", "Trofeos", "Trofeos a medida para premiaciones y reconocimientos."),
    ("llaveros", "Llaveros", "Llaveros personalizados con logo de empresa o diseño libre."),
    ("pins", "Pins", "Pins personalizados para marcas, equipos y eventos."),
    ("posavasos", "Posavasos", "Sets de posavasos personalizados."),
    ("escritorio", "Escritorio y hogar", "Accesorios de escritorio y hogar personalizables."),
    ("packs", "Packs", "Packs de varios productos: corporativos, fidgets y más."),
    ("proyectos", "Proyectos personalizados", "¿Tienes una idea distinta? Cotiza tu proyecto a medida."),
]


def upgrade() -> None:
    op.create_table(
        "categorias_catalogo",
        sa.Column("slug", sa.String(80), primary_key=True),
        sa.Column("nombre", sa.String(100), nullable=False),
        sa.Column("descripcion", sa.Text(), nullable=False, server_default=""),
        sa.Column("orden", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("activa", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("creado_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("actualizado_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )

    tabla = sa.table(
        "categorias_catalogo",
        sa.column("slug", sa.String),
        sa.column("nombre", sa.String),
        sa.column("descripcion", sa.Text),
        sa.column("orden", sa.Integer),
    )
    op.bulk_insert(
        tabla,
        [
            {"slug": slug, "nombre": nombre, "descripcion": descripcion, "orden": orden}
            for orden, (slug, nombre, descripcion) in enumerate(_CATEGORIAS_INICIALES)
        ],
    )


def downgrade() -> None:
    op.drop_table("categorias_catalogo")
