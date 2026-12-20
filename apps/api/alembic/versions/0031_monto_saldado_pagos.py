"""Distingue lo que el cliente paga (monto, con el descuento por
transferencia aplicado) de lo que ese pago salda contra el total del
pedido (monto_saldado, nominal): sin esto, pagar siempre por transferencia
dejaba el pedido eternamente "parcialmente pagado" aunque ya se hubieran
pagado todas las etapas, porque el descuento nunca sumaba el 100% del
total en dólares reales.

Revision ID: 0028
Revises: 0027
Create Date: 2026-12-20

"""
from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "0031"
down_revision: Union[str, None] = "0030"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("pagos_pedido", sa.Column("monto_saldado", sa.Numeric(12, 2), nullable=True))
    op.execute("UPDATE pagos_pedido SET monto_saldado = monto")
    op.alter_column("pagos_pedido", "monto_saldado", nullable=False)


def downgrade() -> None:
    op.drop_column("pagos_pedido", "monto_saldado")
