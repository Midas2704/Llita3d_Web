"""Configuración de marca editable desde el perfil (dominio ADM)

Revision ID: 0017
Revises: 0016
Create Date: 2026-12-18

"""
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0017"
down_revision: Union[str, None] = "0016"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

NOMBRE_NEGOCIO_DEFECTO = "Llita.3D"
SLOGAN_DEFECTO = (
    "Medallas, trofeos, llaveros, pins y merchandising corporativo, impresos en 3D "
    "y personalizados a tu medida."
)
WHATSAPP_DEFECTO = "56948752240"
COLOR_PRIMARIO_DEFECTO = "#2F8AF9"
COLOR_ACENTO_DEFECTO = "#3EBAF4"


def upgrade() -> None:
    op.create_table(
        "configuracion_marca",
        sa.Column("id", sa.String(20), primary_key=True),
        sa.Column("nombre_negocio", sa.String(120), nullable=False),
        sa.Column("slogan", sa.String(300), nullable=False),
        sa.Column("whatsapp", sa.String(20), nullable=False),
        sa.Column("color_primario", sa.String(7), nullable=False),
        sa.Column("color_acento", sa.String(7), nullable=False),
        sa.Column("url_logo", sa.String(500), nullable=True),
        sa.Column("url_logo_icon", sa.String(500), nullable=True),
        sa.Column("url_favicon", sa.String(500), nullable=True),
        sa.Column("redes_sociales", postgresql.JSONB(), nullable=False, server_default="{}"),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.execute(
        sa.text(
            """
            INSERT INTO configuracion_marca
                (id, nombre_negocio, slogan, whatsapp, color_primario, color_acento, redes_sociales)
            VALUES
                (:id, :nombre, :slogan, :whatsapp, :primario, :acento, '{}')
            """
        ).bindparams(
            id="global",
            nombre=NOMBRE_NEGOCIO_DEFECTO,
            slogan=SLOGAN_DEFECTO,
            whatsapp=WHATSAPP_DEFECTO,
            primario=COLOR_PRIMARIO_DEFECTO,
            acento=COLOR_ACENTO_DEFECTO,
        )
    )


def downgrade() -> None:
    op.drop_table("configuracion_marca")
