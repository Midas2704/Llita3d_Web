"""Centro de control (configuracion_global) y FAQ editable (preguntas_frecuentes), dominio ADM/MKT

Revision ID: 0035
Revises: 0034
Create Date: 2026-12-23

"""
from typing import Sequence, Union
from uuid import uuid4

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0035"
down_revision: Union[str, None] = "0034"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

#: Mismos valores de fábrica que app/models/configuracion_global.py (duplicados aquí a
#: propósito: una migración ya aplicada no debe depender del estado actual del modelo).
EMAIL_CONTACTO_DEFECTO = "llita.3d@gmail.com"
HORARIO_ATENCION_DEFECTO = "Lunes a viernes, 9:00 a 18:00 hrs."
ZONA_COBERTURA_DEFECTO = "Despacho a todo Chile. Retiro en taller disponible en Santiago."
TIEMPO_RESPUESTA_COTIZACION_DEFECTO = "Respondemos tu cotización dentro de 24 a 48 horas hábiles."
LIMITE_INTENTOS_IA_DEFECTO = 3
UMBRAL_STOCK_BAJO_DEFECTO_GRAMOS = 200

MAQUINAS_DEFECTO = [
    {
        "nombre": "Bambu Lab A1 #1",
        "descripcion": (
            "Impresora FDM de alta velocidad con sistema AMS para cambio automático de hasta 4 "
            "filamentos, ideal para piezas multicolor."
        ),
    },
    {
        "nombre": "Bambu Lab A1 #2",
        "descripcion": (
            "Segunda unidad idéntica, nos permite correr dos trabajos en paralelo y reducir los "
            "tiempos de entrega en pedidos grandes."
        ),
    },
]

CARACTERISTICAS_DEFECTO = [
    {"label": "Volumen máx.", "valor": "256 × 256 × 256 mm"},
    {"label": "Multicolor", "valor": "Hasta 4 filamentos (AMS)"},
    {"label": "Tolerancia referencial", "valor": "± 0.2 mm"},
    {"label": "Tecnología", "valor": "FDM (filamento fundido)"},
    {"label": "Colores", "valor": "Múltiples por filamento"},
]

MATERIALES_DEFECTO = [
    {
        "nombre": "PLA",
        "texto": "El más usado. Buen detalle y acabado, ideal para piezas decorativas de interior.",
    },
    {
        "nombre": "PETG",
        "texto": (
            "Más resistente y tolerante a la humedad y el sol. Buena opción para piezas "
            "funcionales o de exterior."
        ),
    },
    {
        "nombre": "TPU",
        "texto": (
            "Flexible y resistente a la abrasión. Perfecto para piezas que necesitan doblarse o "
            "amortiguar impactos."
        ),
    },
]

NOTA_ABS_ASA_DEFECTO = (
    "No trabajamos con ABS/ASA de forma estándar: nuestras impresoras no tienen cámara cerrada, "
    "lo que afecta la calidad de esos materiales."
)

PREGUNTAS_DEFECTO = [
    (
        "¿Cómo pido una cotización?",
        'Completa el formulario en "Cotizar" con lo que necesitas (producto, cantidad, colores). '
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
        "Sí. Puedes subir tu logo o referencia al cotizar, o describir la idea en observaciones y "
        "la afinamos contigo antes de producir.",
    ),
    (
        "¿En qué materiales imprimen?",
        "Trabajamos principalmente en PLA y PETG, y TPU para piezas flexibles. Revisa la ficha "
        "técnica de materiales para tolerancias y tamaño máximo de impresión.",
    ),
    (
        "¿Hacen envíos?",
        "Sí, coordinamos despacho una vez pagado el pedido. El estado de envío queda disponible en "
        'tu cuenta dentro de "Mis pedidos".',
    ),
]


def upgrade() -> None:
    op.create_table(
        "configuracion_global",
        sa.Column("id", sa.String(20), primary_key=True),
        sa.Column("email_contacto_publico", sa.String(200), nullable=False),
        sa.Column("horario_atencion", sa.String(300), nullable=False),
        sa.Column("zona_cobertura", sa.String(300), nullable=False),
        sa.Column("tiempo_respuesta_cotizacion", sa.String(300), nullable=False),
        sa.Column("limite_intentos_ia_cotizador", sa.Integer(), nullable=False),
        sa.Column("limite_intentos_ia_diseno", sa.Integer(), nullable=False),
        sa.Column("umbral_stock_bajo_default_gramos", sa.Integer(), nullable=False),
        sa.Column("impresion3d_maquinas", postgresql.JSONB(), nullable=False),
        sa.Column("impresion3d_caracteristicas", postgresql.JSONB(), nullable=False),
        sa.Column("impresion3d_materiales", postgresql.JSONB(), nullable=False),
        sa.Column("impresion3d_nota_abs_asa", sa.Text(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.execute(
        sa.text(
            """
            INSERT INTO configuracion_global
                (id, email_contacto_publico, horario_atencion, zona_cobertura,
                 tiempo_respuesta_cotizacion, limite_intentos_ia_cotizador,
                 limite_intentos_ia_diseno, umbral_stock_bajo_default_gramos,
                 impresion3d_maquinas, impresion3d_caracteristicas, impresion3d_materiales,
                 impresion3d_nota_abs_asa)
            VALUES
                (:id, :email, :horario, :cobertura, :respuesta, :limite_ia1, :limite_ia2,
                 :umbral, :maquinas, :caracteristicas, :materiales, :nota)
            """
        ).bindparams(
            sa.bindparam("maquinas", type_=postgresql.JSONB),
            sa.bindparam("caracteristicas", type_=postgresql.JSONB),
            sa.bindparam("materiales", type_=postgresql.JSONB),
            id="global",
            email=EMAIL_CONTACTO_DEFECTO,
            horario=HORARIO_ATENCION_DEFECTO,
            cobertura=ZONA_COBERTURA_DEFECTO,
            respuesta=TIEMPO_RESPUESTA_COTIZACION_DEFECTO,
            limite_ia1=LIMITE_INTENTOS_IA_DEFECTO,
            limite_ia2=LIMITE_INTENTOS_IA_DEFECTO,
            umbral=UMBRAL_STOCK_BAJO_DEFECTO_GRAMOS,
            maquinas=MAQUINAS_DEFECTO,
            caracteristicas=CARACTERISTICAS_DEFECTO,
            materiales=MATERIALES_DEFECTO,
            nota=NOTA_ABS_ASA_DEFECTO,
        )
    )

    op.create_table(
        "preguntas_frecuentes",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("pregunta", sa.String(300), nullable=False),
        sa.Column("respuesta", sa.Text(), nullable=False),
        sa.Column("activa", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("orden", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    preguntas_table = sa.table(
        "preguntas_frecuentes",
        sa.column("id", postgresql.UUID(as_uuid=True)),
        sa.column("pregunta", sa.String),
        sa.column("respuesta", sa.Text),
        sa.column("orden", sa.Integer),
    )
    op.bulk_insert(
        preguntas_table,
        [
            {"id": uuid4(), "pregunta": pregunta, "respuesta": respuesta, "orden": i}
            for i, (pregunta, respuesta) in enumerate(PREGUNTAS_DEFECTO)
        ],
    )


def downgrade() -> None:
    op.drop_table("preguntas_frecuentes")
    op.drop_table("configuracion_global")
