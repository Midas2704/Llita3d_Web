"""Página Nosotros editable desde admin: textos + equipo (dominio MKT)

Revision ID: 0026
Revises: 0025
Create Date: 2026-12-20

"""
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0026"
down_revision: Union[str, None] = "0025"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

INTRO_DEFECTO = (
    "Llita.3D nació de una pasión por la impresión 3D y las ganas de acercar esta tecnología a "
    "personas, clubes y empresas que buscan piezas únicas, personalizadas y de calidad."
)
MISION_DEFECTO = (
    "Hacer que la impresión 3D sea accesible y confiable para cualquier proyecto: medallas para "
    "un campeonato, merchandising para una marca o esa pieza puntual que no se encuentra en "
    "ninguna tienda."
)
POR_QUE_DEFECTO = (
    "Porque permite crear piezas a medida sin los costos ni los tiempos de los moldes "
    "tradicionales. Cada diseño se puede ajustar, personalizar y producir en pocos días, "
    "adaptándose a lo que el cliente realmente necesita."
)


def upgrade() -> None:
    op.create_table(
        "pagina_nosotros",
        sa.Column("id", sa.String(20), primary_key=True),
        sa.Column("intro", sa.Text(), nullable=False),
        sa.Column("mision", sa.Text(), nullable=False),
        sa.Column("por_que_impresion_3d", sa.Text(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.execute(
        sa.text(
            """
            INSERT INTO pagina_nosotros (id, intro, mision, por_que_impresion_3d)
            VALUES (:id, :intro, :mision, :por_que)
            """
        ).bindparams(id="global", intro=INTRO_DEFECTO, mision=MISION_DEFECTO, por_que=POR_QUE_DEFECTO)
    )

    op.create_table(
        "equipo_miembros",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("nombre", sa.String(120), nullable=False),
        sa.Column("cargo", sa.String(120), nullable=False, server_default=""),
        sa.Column("descripcion", sa.Text(), nullable=False, server_default=""),
        sa.Column("foto_url", sa.String(500), nullable=True),
        sa.Column("orden", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("visible", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )


def downgrade() -> None:
    op.drop_table("equipo_miembros")
    op.drop_table("pagina_nosotros")
