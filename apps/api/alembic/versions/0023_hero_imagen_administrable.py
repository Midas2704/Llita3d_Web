"""Portada (Hero) administrable con una sola imagen/GIF: columnas de imagen
desktop/mobile + ajuste/posición/zoom en configuracion_marca, y tabla
medios_hero como historial de imágenes subidas (para seleccionarlas de
nuevo sin volver a subirlas). No se toca ni se elimina la columna
`imagenes_hero` existente (no destructivo); simplemente deja de usarse en
el nuevo Hero de una sola imagen.

Revision ID: 0023
Revises: 0022
Create Date: 2026-12-20

"""
from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "0023"
down_revision: Union[str, None] = "0022"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "configuracion_marca", sa.Column("hero_imagen_url", sa.String(length=500), nullable=True)
    )
    op.add_column(
        "configuracion_marca", sa.Column("hero_imagen_alt", sa.String(length=200), nullable=True)
    )
    op.add_column(
        "configuracion_marca", sa.Column("hero_imagen_mobil_url", sa.String(length=500), nullable=True)
    )
    op.add_column(
        "configuracion_marca", sa.Column("hero_imagen_mobil_alt", sa.String(length=200), nullable=True)
    )
    op.add_column(
        "configuracion_marca",
        sa.Column("hero_ajuste", sa.String(length=10), nullable=False, server_default="contain"),
    )
    op.add_column(
        "configuracion_marca",
        sa.Column("hero_posicion_x", sa.Integer(), nullable=False, server_default="50"),
    )
    op.add_column(
        "configuracion_marca",
        sa.Column("hero_posicion_y", sa.Integer(), nullable=False, server_default="50"),
    )
    op.add_column(
        "configuracion_marca",
        sa.Column("hero_zoom", sa.Integer(), nullable=False, server_default="100"),
    )

    op.create_table(
        "medios_hero",
        sa.Column("id", sa.String(length=36), primary_key=True),
        sa.Column("url", sa.String(length=500), nullable=False),
        sa.Column("alt", sa.String(length=200), nullable=True),
        sa.Column("es_animado", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("creado_en", sa.DateTime(timezone=True), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("medios_hero")
    op.drop_column("configuracion_marca", "hero_zoom")
    op.drop_column("configuracion_marca", "hero_posicion_y")
    op.drop_column("configuracion_marca", "hero_posicion_x")
    op.drop_column("configuracion_marca", "hero_ajuste")
    op.drop_column("configuracion_marca", "hero_imagen_mobil_alt")
    op.drop_column("configuracion_marca", "hero_imagen_mobil_url")
    op.drop_column("configuracion_marca", "hero_imagen_alt")
    op.drop_column("configuracion_marca", "hero_imagen_url")
