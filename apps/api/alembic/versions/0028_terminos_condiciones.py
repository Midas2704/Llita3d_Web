"""Términos y condiciones editables desde el perfil (dominio ADM)

Revision ID: 0028
Revises: 0027
Create Date: 2026-12-20

"""
from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "0028"
down_revision: Union[str, None] = "0027"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

CONDICIONES_GENERALES_DEFECTO = (
    "Llita.3D fabrica piezas impresas en 3D personalizadas según lo acordado con cada cliente en "
    "la cotización (medidas, color, material y cantidad). Cada cotización vence a los 15 días de "
    "emitida si no ha sido pagada.\n\n"
    "Al confirmar un pedido, el cliente acepta estos términos y condiciones vigentes al momento de "
    "la compra."
)

PLAZOS_ENTREGA_DEFECTO = (
    "El plazo de fabricación referencial es de 5 a 10 días hábiles desde la confirmación del pago, "
    "según la complejidad y cantidad de piezas del pedido. Este plazo no incluye el tiempo de envío.\n\n"
    "Los plazos son estimados y pueden variar por disponibilidad de materiales o volumen de pedidos "
    "en producción. Cualquier cambio relevante se informa al cliente por WhatsApp o correo."
)

CONDICIONES_PAGO_DEFECTO = (
    "Para pedidos personalizados se solicita un adelanto del 50% del valor total para iniciar la "
    "producción; el saldo restante se paga antes del despacho o al recibir el pedido.\n\n"
    "El medio de pago actualmente disponible es transferencia bancaria. Los datos de transferencia "
    "se entregan junto con la cotización aprobada."
)

CANCELACIONES_DEFECTO = (
    "El cliente puede cancelar un pedido sin costo mientras no haya comenzado la producción: se "
    "devuelve el 100% de lo pagado.\n\n"
    "Una vez iniciada la producción (impresión de la o las piezas), el adelanto no es reembolsable, "
    "ya que cubre el material y tiempo de máquina ya utilizados."
)

DEVOLUCIONES_DEFECTO = (
    "Al ser piezas personalizadas, no se aceptan devoluciones por cambio de opinión una vez "
    "fabricadas conforme a lo cotizado.\n\n"
    "Se aceptan reclamos y se evalúa reposición o reembolso solo ante un defecto de fabricación "
    "comprobable (pieza rota, mal impresa o que no corresponde a lo cotizado), informado dentro de "
    "48 horas desde la recepción, con fotos del producto.\n\n"
    "El envío corre por cuenta del cliente y Llita.3D no se hace responsable por daños ocurridos "
    "durante el transporte una vez despachado el pedido. Para reclamos o dudas, contactar por "
    "WhatsApp o al correo llita.3d@gmail.com."
)


def upgrade() -> None:
    op.create_table(
        "terminos_condiciones",
        sa.Column("id", sa.String(20), primary_key=True),
        sa.Column("condiciones_generales", sa.Text(), nullable=False),
        sa.Column("plazos_entrega", sa.Text(), nullable=False),
        sa.Column("condiciones_pago", sa.Text(), nullable=False),
        sa.Column("cancelaciones", sa.Text(), nullable=False),
        sa.Column("politica_devoluciones", sa.Text(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.execute(
        sa.text(
            """
            INSERT INTO terminos_condiciones
                (id, condiciones_generales, plazos_entrega, condiciones_pago,
                 cancelaciones, politica_devoluciones)
            VALUES
                (:id, :generales, :plazos, :pago, :cancelaciones, :devoluciones)
            """
        ).bindparams(
            id="global",
            generales=CONDICIONES_GENERALES_DEFECTO,
            plazos=PLAZOS_ENTREGA_DEFECTO,
            pago=CONDICIONES_PAGO_DEFECTO,
            cancelaciones=CANCELACIONES_DEFECTO,
            devoluciones=DEVOLUCIONES_DEFECTO,
        )
    )


def downgrade() -> None:
    op.drop_table("terminos_condiciones")
