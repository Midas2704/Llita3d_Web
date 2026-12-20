"""Condiciones de pago configurables: adelanto 50% (editable) para pedidos
personalizados, saldo al recibir. La tienda (compra directa) sigue pagando
100% al momento, sin excepción (ver OrigenPedido).

- `configuracion_pagos`: agrega % de adelanto, texto de condiciones editable
  y si aplica "pago al recibir".
- `pedidos`: agrega `origen` (PERSONALIZADO/TIENDA) para saber qué regla de
  pago aplica.
- `pagos_pedido`: pasa de 1 pago por pedido (PK=pedido_id) a 1 o 2 pagos
  (ADELANTO+SALDO, o COMPLETO para tienda), con PK propia + `tipo`.
- `estado_pedido`: agrega PAGADO_PARCIALMENTE (adelanto confirmado) y
  PAGADO_COMPLETO (saldo confirmado). PAGADO sigue significando "100% pagado
  de una vez" (tienda).

Revision ID: 0026
Revises: 0025
Create Date: 2026-12-20

"""
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0029"
down_revision: Union[str, None] = "0028"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

TEXTO_CONDICIONES_PAGO_DEFAULT = (
    "Pedidos personalizados: se cobra un adelanto del 50% al aprobar la "
    "cotización. El saldo restante se paga al recibir el producto. "
    "Compras en la tienda: se pagan 100% al momento de la compra."
)


def upgrade() -> None:
    op.execute("ALTER TYPE estado_pedido ADD VALUE IF NOT EXISTS 'PAGADO_PARCIALMENTE'")
    op.execute("ALTER TYPE estado_pedido ADD VALUE IF NOT EXISTS 'PAGADO_COMPLETO'")

    origen_pedido = postgresql.ENUM("PERSONALIZADO", "TIENDA", name="origen_pedido")
    origen_pedido.create(op.get_bind())
    tipo_pago = postgresql.ENUM("COMPLETO", "ADELANTO", "SALDO", name="tipo_pago")
    tipo_pago.create(op.get_bind())

    op.add_column(
        "configuracion_pagos",
        sa.Column(
            "adelanto_pedido_personalizado_pct",
            sa.Numeric(5, 4),
            nullable=False,
            server_default="0.5",
        ),
    )
    op.add_column(
        "configuracion_pagos",
        sa.Column(
            "texto_condiciones_pago",
            sa.Text(),
            nullable=False,
            server_default=TEXTO_CONDICIONES_PAGO_DEFAULT,
        ),
    )
    op.add_column(
        "configuracion_pagos",
        sa.Column("pago_al_recibir_habilitado", sa.Boolean(), nullable=False, server_default=sa.true()),
    )

    op.add_column(
        "pedidos",
        sa.Column(
            "origen", origen_pedido, nullable=False, server_default="PERSONALIZADO"
        ),
    )
    # Los pedidos existentes creados vía /compra-directa o /compra-carrito
    # (tienda) no quedaron marcados al nacer; se detectan por la nota de
    # historial que dejan esos endpoints y se corrigen aquí para que
    # mantengan la regla de pago 100% que ya tenían.
    op.execute(
        """
        UPDATE pedidos SET origen = 'TIENDA'
        WHERE id IN (
            SELECT pedido_id FROM eventos_historial_pedido
            WHERE nota IN (
                'Compra inmediata desde /tienda.',
                'Compra inmediata desde el carrito de /tienda.'
            )
        )
        """
    )

    op.add_column("pagos_pedido", sa.Column("id", postgresql.UUID(as_uuid=True), nullable=True))
    op.execute("UPDATE pagos_pedido SET id = gen_random_uuid()")
    op.add_column(
        "pagos_pedido",
        sa.Column("tipo", tipo_pago, nullable=False, server_default="COMPLETO"),
    )
    op.drop_constraint("pagos_pedido_pkey", "pagos_pedido", type_="primary")
    op.alter_column("pagos_pedido", "id", nullable=False)
    op.create_primary_key("pagos_pedido_pkey", "pagos_pedido", ["id"])
    op.create_index("ix_pagos_pedido_pedido_id", "pagos_pedido", ["pedido_id"])


def downgrade() -> None:
    op.drop_index("ix_pagos_pedido_pedido_id", table_name="pagos_pedido")
    op.drop_constraint("pagos_pedido_pkey", "pagos_pedido", type_="primary")
    op.create_primary_key("pagos_pedido_pkey", "pagos_pedido", ["pedido_id"])
    op.drop_column("pagos_pedido", "tipo")
    op.drop_column("pagos_pedido", "id")

    op.drop_column("pedidos", "origen")
    op.execute("DROP TYPE origen_pedido")

    op.drop_column("configuracion_pagos", "pago_al_recibir_habilitado")
    op.drop_column("configuracion_pagos", "texto_condiciones_pago")
    op.drop_column("configuracion_pagos", "adelanto_pedido_personalizado_pct")
    op.execute("DROP TYPE tipo_pago")
    # Postgres no soporta quitar un valor de un enum directamente (igual que
    # 0014): no hay downgrade real para PAGADO_PARCIALMENTE/PAGADO_COMPLETO.
