"""FAQ editable desde /admin/faq (dominio MKT)

Antes el FAQ del home (apps/web/components/Faq.tsx) era un array estático en
código. Esta migración crea la tabla y siembra el contenido que ya estaba ahí
para no perderlo; de aquí en adelante se edita desde el panel admin.

Revision ID: 0035
Revises: 0034
Create Date: 2026-12-22

"""
import uuid
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0035"
down_revision: Union[str, None] = "0034"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

FAQ_ITEMS_TABLE = sa.table(
    "faq_items",
    sa.column("id", postgresql.UUID(as_uuid=True)),
    sa.column("pregunta", sa.String),
    sa.column("respuesta", sa.Text),
    sa.column("orden", sa.Integer),
    sa.column("activo", sa.Boolean),
)

PREGUNTAS_ACTUALES = [
    (
        "¿Cómo pido una cotización?",
        "Completa el formulario en \"Cotizar\" con lo que necesitas (producto, cantidad, colores). "
        "Te contactamos para confirmar precio y plazo; la solicitud en sí no tiene costo.",
    ),
    (
        "¿Cuánto demora la fabricación?",
        "Depende del producto y la cantidad. Cada ficha de producto muestra un plazo estimado "
        "referencial; el plazo definitivo se confirma junto con la cotización.",
    ),
    (
        "¿Qué métodos de pago aceptan?",
        "Por ahora el pago se confirma por transferencia bancaria una vez aprobada la cotización. "
        "Estamos evaluando sumar otros medios de pago.",
    ),
    (
        "¿Puedo pedir un diseño personalizado?",
        "Sí. Puedes subir tu logo o referencia al cotizar, o describir la idea en observaciones y la "
        "afinamos contigo antes de producir.",
    ),
    (
        "¿En qué materiales imprimen?",
        "Trabajamos principalmente en PLA y PETG, y TPU para piezas flexibles. Revisa la ficha técnica "
        "de materiales para tolerancias y tamaño máximo de impresión.",
    ),
    (
        "¿Hacen envíos?",
        "Sí, coordinamos despacho una vez pagado el pedido. El estado de envío queda disponible en tu "
        "cuenta dentro de \"Mis pedidos\".",
    ),
]


def upgrade() -> None:
    op.create_table(
        "faq_items",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("pregunta", sa.String(300), nullable=False),
        sa.Column("respuesta", sa.Text(), nullable=False, server_default=""),
        sa.Column("orden", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("activo", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.bulk_insert(
        FAQ_ITEMS_TABLE,
        [
            {
                "id": uuid.uuid4(),
                "pregunta": pregunta,
                "respuesta": respuesta,
                "orden": orden,
                "activo": True,
            }
            for orden, (pregunta, respuesta) in enumerate(PREGUNTAS_ACTUALES)
        ],
    )


def downgrade() -> None:
    op.drop_table("faq_items")
