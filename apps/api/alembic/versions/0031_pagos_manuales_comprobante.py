"""Pagos manuales con comprobante: Jefa puede registrar un pago que recibió
fuera de la plataforma (WhatsApp, transferencia directa) por cualquier
monto, y debe adjuntar un comprobante para constatarlo. También se exige
comprobante para confirmar un pago iniciado online desde el checkout.

Revision ID: 0031
Revises: 0030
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
    op.add_column("pagos_pedido", sa.Column("comprobante_url", sa.String(300), nullable=True))
    op.execute("ALTER TYPE tipo_pago ADD VALUE IF NOT EXISTS 'MANUAL'")


def downgrade() -> None:
    op.drop_column("pagos_pedido", "comprobante_url")
    # Postgres no soporta quitar un valor de un enum directamente (igual
    # que 0014/0026): no hay downgrade real para el valor 'MANUAL'.
