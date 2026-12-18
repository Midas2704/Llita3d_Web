"""Clientes, pedidos/cotizaciones y submissions (COM/CLI) — sin datos de ejemplo

Revision ID: 0003
Revises: 0002
Create Date: 2026-12-18

"""
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0003"
down_revision: Union[str, None] = "0002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

ESTADOS_PEDIDO = (
    "SOLICITADO",
    "EN_COTIZACION",
    "COTIZADO",
    "RECHAZADO",
    "PENDIENTE_PAGO",
    "PAGADO",
    "EN_PRODUCCION",
    "LISTO",
    "ENTREGADO",
    "CANCELADO",
)
METODOS_PAGO = ("TRANSFERENCIA", "WEBPAY", "MERCADOPAGO")
TIPOS_SUBMISSION = ("SOLICITUD_COTIZACION", "CONTACTO")


def upgrade() -> None:
    bind = op.get_bind()

    estado_pedido_enum = postgresql.ENUM(*ESTADOS_PEDIDO, name="estado_pedido")
    estado_pedido_enum.create(bind)
    estado_pedido_enum = postgresql.ENUM(*ESTADOS_PEDIDO, name="estado_pedido", create_type=False)

    metodo_pago_enum = postgresql.ENUM(*METODOS_PAGO, name="metodo_pago")
    metodo_pago_enum.create(bind)
    metodo_pago_enum = postgresql.ENUM(*METODOS_PAGO, name="metodo_pago", create_type=False)

    tipo_submission_enum = postgresql.ENUM(*TIPOS_SUBMISSION, name="tipo_submission")
    tipo_submission_enum.create(bind)
    tipo_submission_enum = postgresql.ENUM(*TIPOS_SUBMISSION, name="tipo_submission", create_type=False)

    op.create_table(
        "clientes",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("nombre", sa.String(120), nullable=False),
        sa.Column("email", sa.String(255), nullable=False, unique=True),
        sa.Column("hashed_password", sa.String(255), nullable=False),
        sa.Column("telefono", sa.String(30), nullable=False, server_default=""),
        sa.Column("direccion", sa.String(200), nullable=False, server_default=""),
        sa.Column("is_active", sa.Boolean, nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_clientes_email", "clientes", ["email"])

    op.create_table(
        "pedidos",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("referencia", sa.String(40), nullable=False, unique=True),
        sa.Column("cliente_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("clientes.id"), nullable=False),
        sa.Column("producto_slug", sa.String(120), nullable=False),
        sa.Column("producto_nombre", sa.String(200), nullable=False),
        sa.Column("cantidad", sa.Integer, nullable=False),
        sa.Column("estado", estado_pedido_enum, nullable=False, server_default="SOLICITADO"),
        sa.Column("total", sa.Numeric(12, 2), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_pedidos_referencia", "pedidos", ["referencia"])

    op.create_table(
        "eventos_historial_pedido",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("pedido_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("pedidos.id"), nullable=False),
        sa.Column("estado", estado_pedido_enum, nullable=False),
        sa.Column("fecha", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("nota", sa.String(500), nullable=True),
    )

    op.create_table(
        "pagos_pedido",
        sa.Column("pedido_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("pedidos.id"), primary_key=True),
        sa.Column("metodo", metodo_pago_enum, nullable=False),
        sa.Column("monto", sa.Numeric(12, 2), nullable=False),
        sa.Column("referencia", sa.String(60), nullable=False),
        sa.Column("instrucciones", sa.Text, nullable=False),
        sa.Column("creado_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("confirmado_en", sa.DateTime(timezone=True), nullable=True),
        sa.Column("nota_confirmacion", sa.String(500), nullable=True),
    )

    op.create_table(
        "submissions",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("tipo", tipo_submission_enum, nullable=False),
        sa.Column("referencia", sa.String(40), nullable=False, unique=True),
        sa.Column("datos", postgresql.JSONB, nullable=False),
        sa.Column("recibido_en", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_submissions_referencia", "submissions", ["referencia"])


def downgrade() -> None:
    op.drop_index("ix_submissions_referencia", table_name="submissions")
    op.drop_table("submissions")
    op.drop_table("pagos_pedido")
    op.drop_table("eventos_historial_pedido")
    op.drop_index("ix_pedidos_referencia", table_name="pedidos")
    op.drop_table("pedidos")
    op.drop_index("ix_clientes_email", table_name="clientes")
    op.drop_table("clientes")
    postgresql.ENUM(name="tipo_submission").drop(op.get_bind())
    postgresql.ENUM(name="metodo_pago").drop(op.get_bind())
    postgresql.ENUM(name="estado_pedido").drop(op.get_bind())
