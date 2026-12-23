"""Tarjeta virtual de fidelización (sellos por compra)

Un sello por pedido entregado; al llegar a N sellos (configurable) el
cliente gana una recompensa. Dominio COM/CLI.

Revision ID: 0035
Revises: 0034
Create Date: 2026-12-23

"""
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0035"
down_revision: Union[str, None] = "0034"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def _tipo_recompensa_enum(create_type: bool) -> postgresql.ENUM:
    return postgresql.ENUM(
        "DESCUENTO_10PCT",
        "DESCUENTO_20PCT",
        "ENVIO_GRATIS",
        "MATERIAL_PREMIUM",
        "PERSONALIZADO",
        name="tipo_recompensa_fidelizacion",
        create_type=create_type,
    )

SELLOS_PARA_RECOMPENSA_DEFAULT = 10
DESCRIPCION_RECOMPENSA_DEFAULT = "10% de descuento en tu próximo pedido"


def upgrade() -> None:
    bind = op.get_bind()
    _tipo_recompensa_enum(create_type=True).create(bind, checkfirst=True)

    op.create_table(
        "config_tarjeta_fidelizacion",
        sa.Column("id", sa.String(20), primary_key=True),
        sa.Column("activa", sa.Boolean(), nullable=False),
        sa.Column("sellos_para_recompensa", sa.Integer(), nullable=False),
        sa.Column("tipo_recompensa", _tipo_recompensa_enum(create_type=False), nullable=False),
        sa.Column("descripcion_recompensa", sa.Text(), nullable=False),
        sa.Column("mostrar_progreso_publico", sa.Boolean(), nullable=False),
        sa.Column("actualizado_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.execute(
        sa.text(
            "INSERT INTO config_tarjeta_fidelizacion "
            "(id, activa, sellos_para_recompensa, tipo_recompensa, descripcion_recompensa, "
            "mostrar_progreso_publico) "
            "VALUES ('global', false, :sellos, 'DESCUENTO_10PCT', :descripcion, true)"
        ).bindparams(sellos=SELLOS_PARA_RECOMPENSA_DEFAULT, descripcion=DESCRIPCION_RECOMPENSA_DEFAULT)
    )

    op.create_table(
        "tarjetas_fidelizacion",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("cliente_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("sellos_actuales", sa.Integer(), nullable=False),
        sa.Column("sellos_para_recompensa", sa.Integer(), nullable=False),
        sa.Column("recompensas_ganadas", sa.Integer(), nullable=False),
        sa.Column("recompensas_canjeadas", sa.Integer(), nullable=False),
        sa.Column("activa", sa.Boolean(), nullable=False),
        sa.Column("creado_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("actualizado_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["cliente_id"], ["clientes.id"]),
        sa.UniqueConstraint("cliente_id", name="uq_tarjeta_fidelizacion_cliente"),
    )
    op.create_index(
        "ix_tarjetas_fidelizacion_cliente_id", "tarjetas_fidelizacion", ["cliente_id"], unique=True
    )

    op.create_table(
        "sellos_tarjeta",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("tarjeta_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("pedido_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("sello_numero", sa.Integer(), nullable=False),
        sa.Column("creado_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["tarjeta_id"], ["tarjetas_fidelizacion.id"]),
        sa.ForeignKeyConstraint(["pedido_id"], ["pedidos.id"]),
        sa.UniqueConstraint("pedido_id", name="uq_sello_tarjeta_pedido"),
    )
    op.create_index("ix_sellos_tarjeta_tarjeta_id", "sellos_tarjeta", ["tarjeta_id"])

    op.create_table(
        "recompensas_tarjeta",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("tarjeta_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("numero_recompensa", sa.Integer(), nullable=False),
        sa.Column("tipo", _tipo_recompensa_enum(create_type=False), nullable=False),
        sa.Column("descripcion", sa.Text(), nullable=False),
        sa.Column("canjeada", sa.Boolean(), nullable=False),
        sa.Column("pedido_canje_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("creado_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("canjeada_en", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["tarjeta_id"], ["tarjetas_fidelizacion.id"]),
        sa.ForeignKeyConstraint(["pedido_canje_id"], ["pedidos.id"]),
    )
    op.create_index("ix_recompensas_tarjeta_tarjeta_id", "recompensas_tarjeta", ["tarjeta_id"])


def downgrade() -> None:
    op.drop_index("ix_recompensas_tarjeta_tarjeta_id", table_name="recompensas_tarjeta")
    op.drop_table("recompensas_tarjeta")
    op.drop_index("ix_sellos_tarjeta_tarjeta_id", table_name="sellos_tarjeta")
    op.drop_table("sellos_tarjeta")
    op.drop_index("ix_tarjetas_fidelizacion_cliente_id", table_name="tarjetas_fidelizacion")
    op.drop_table("tarjetas_fidelizacion")
    op.drop_table("config_tarjeta_fidelizacion")
    _tipo_recompensa_enum(create_type=True).drop(op.get_bind(), checkfirst=True)
