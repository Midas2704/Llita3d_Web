"""Sistema de misiones y recompensas para clientes (dominio MKT/CLI). Tabla
`misiones` (definición, creada por Jefa desde /admin/misiones) y
`misiones_completadas` (misiones reclamadas/completadas por cada cliente).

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


def upgrade() -> None:
    bind = op.get_bind()

    tipo_mision = postgresql.ENUM("ACTIVIDAD", "RRSS", name="tipo_mision")
    tipo_mision.create(bind)
    tipo_mision = postgresql.ENUM("ACTIVIDAD", "RRSS", name="tipo_mision", create_type=False)

    condicion_mision_tipo = postgresql.ENUM(
        "PEDIDOS_EN_MES", "TOTAL_GASTADO_MES", "PRIMER_PEDIDO", "NTH_PEDIDO", name="condicion_mision_tipo"
    )
    condicion_mision_tipo.create(bind)
    condicion_mision_tipo = postgresql.ENUM(
        "PEDIDOS_EN_MES",
        "TOTAL_GASTADO_MES",
        "PRIMER_PEDIDO",
        "NTH_PEDIDO",
        name="condicion_mision_tipo",
        create_type=False,
    )

    recompensa_mision_tipo = postgresql.ENUM(
        "DESCUENTO_PCT", "PUNTOS", "REGALO_TEXTO", name="recompensa_mision_tipo"
    )
    recompensa_mision_tipo.create(bind)
    recompensa_mision_tipo = postgresql.ENUM(
        "DESCUENTO_PCT", "PUNTOS", "REGALO_TEXTO", name="recompensa_mision_tipo", create_type=False
    )

    estado_mision_completada = postgresql.ENUM(
        "PENDIENTE", "APROBADA", "RECHAZADA", name="estado_mision_completada"
    )
    estado_mision_completada.create(bind)
    estado_mision_completada = postgresql.ENUM(
        "PENDIENTE", "APROBADA", "RECHAZADA", name="estado_mision_completada", create_type=False
    )

    op.create_table(
        "misiones",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("nombre", sa.String(200), nullable=False),
        sa.Column("descripcion", sa.Text(), nullable=False, server_default=""),
        sa.Column("tipo", tipo_mision, nullable=False),
        sa.Column("activo", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("condicion_tipo", condicion_mision_tipo, nullable=True),
        sa.Column("condicion_valor", sa.Numeric(12, 2), nullable=True),
        sa.Column("periodo_dias", sa.Integer(), nullable=True),
        sa.Column("descripcion_accion", sa.Text(), nullable=True),
        sa.Column("requiere_url", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("recompensa_tipo", recompensa_mision_tipo, nullable=False),
        sa.Column("recompensa_valor", sa.Numeric(12, 2), nullable=True),
        sa.Column("recompensa_texto", sa.String(300), nullable=True),
        sa.Column("usos_por_cliente", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "misiones_completadas",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("cliente_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("clientes.id"), nullable=False),
        sa.Column("mision_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("misiones.id"), nullable=False),
        sa.Column("estado", estado_mision_completada, nullable=False, server_default="PENDIENTE"),
        sa.Column("url_evidencia", sa.String(500), nullable=True),
        sa.Column("nota_cliente", sa.String(500), nullable=True),
        sa.Column("nota_staff", sa.String(500), nullable=True),
        sa.Column("revisado_por_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id"), nullable=True),
        sa.Column("creado_en", sa.DateTime(timezone=True), nullable=False),
        sa.Column("revisado_en", sa.DateTime(timezone=True), nullable=True),
        sa.Column("recompensa_aplicada", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("codigo_cupon", sa.String(40), nullable=True),
    )
    op.create_index("ix_misiones_completadas_cliente_id", "misiones_completadas", ["cliente_id"])
    op.create_index("ix_misiones_completadas_mision_id", "misiones_completadas", ["mision_id"])


def downgrade() -> None:
    op.drop_index("ix_misiones_completadas_mision_id", table_name="misiones_completadas")
    op.drop_index("ix_misiones_completadas_cliente_id", table_name="misiones_completadas")
    op.drop_table("misiones_completadas")
    op.drop_table("misiones")

    bind = op.get_bind()
    postgresql.ENUM(name="estado_mision_completada").drop(bind, checkfirst=True)
    postgresql.ENUM(name="recompensa_mision_tipo").drop(bind, checkfirst=True)
    postgresql.ENUM(name="condicion_mision_tipo").drop(bind, checkfirst=True)
    postgresql.ENUM(name="tipo_mision").drop(bind, checkfirst=True)
