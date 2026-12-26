"""Pago en cuotas para pedidos grandes: si el total de un pedido (con envío)
supera un monto mínimo configurable (por defecto $50.000), el cliente puede
elegir en el checkout pagar completo o en 2-3 cuotas (configurable desde
/admin/configuracion/pagos) en vez del flujo normal. Las cuotas se pagan
igual que el adelanto/saldo ya existente (transferencia/Mercado Pago/Flow,
confirmadas con comprobante), sin integración con cuotas de tarjeta de
crédito.

- `configuracion_pagos`: agrega cuotas_habilitado, cuotas_monto_minimo,
  cuotas_maximas.
- `tipo_pago`: agrega el valor 'CUOTA'.
- `cuotas_pedido`: nueva tabla, una fila por cuota del plan (numero, monto,
  vencimiento). No guarda "pagada": se calcula comparando el acumulado de
  cuotas con lo ya pagado del pedido (ver pedidos.py).

Revision ID: 0035
Revises: 0034
Create Date: 2026-12-23

"""
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0041"
down_revision: Union[str, None] = "0040"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("ALTER TYPE tipo_pago ADD VALUE IF NOT EXISTS 'CUOTA'")

    op.add_column(
        "configuracion_pagos",
        sa.Column("cuotas_habilitado", sa.Boolean(), nullable=False, server_default=sa.true()),
    )
    op.add_column(
        "configuracion_pagos",
        sa.Column("cuotas_monto_minimo", sa.Numeric(12, 2), nullable=False, server_default="50000"),
    )
    op.add_column(
        "configuracion_pagos",
        sa.Column("cuotas_maximas", sa.Integer(), nullable=False, server_default="3"),
    )

    op.create_table(
        "cuotas_pedido",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "pedido_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("pedidos.id"),
            nullable=False,
        ),
        sa.Column("numero", sa.Integer(), nullable=False),
        sa.Column("monto", sa.Numeric(12, 2), nullable=False),
        sa.Column("vencimiento", sa.DateTime(timezone=True), nullable=False),
        sa.Column("creado_en", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_cuotas_pedido_pedido_id", "cuotas_pedido", ["pedido_id"])


def downgrade() -> None:
    op.drop_index("ix_cuotas_pedido_pedido_id", table_name="cuotas_pedido")
    op.drop_table("cuotas_pedido")
    op.drop_column("configuracion_pagos", "cuotas_maximas")
    op.drop_column("configuracion_pagos", "cuotas_monto_minimo")
    op.drop_column("configuracion_pagos", "cuotas_habilitado")
    # Postgres no soporta quitar un valor de un enum directamente (igual que
    # 0014/0026/0031): no hay downgrade real para el valor 'CUOTA'.
