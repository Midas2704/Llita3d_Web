from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import Boolean, DateTime, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base

#: Valores de fábrica, iguales a lo que hoy está hardcodeado en el frontend
#: (ContactoForm/CotizarForm/impresion-3d), para que una instalación sin
#: configurar se vea igual que antes de este módulo.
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


def _now() -> datetime:
    return datetime.now(timezone.utc)


class ConfiguracionGlobal(Base):
    """Centro de control: valores operativos y de contenido editables desde
    /admin/configuracion (dominio ADM), fila única id="global". Cubre lo que
    no tiene panel propio (datos de operación, límites de IA, ficha técnica
    de /impresion-3d). No duplica lo que ya es configurable en otro lado
    (marca/colores: ConfiguracionMarca; pagos: ConfiguracionPagos; T&C:
    TerminosCondiciones; tarifas: TarifaBase; banner: MensajeBanner)."""

    __tablename__ = "configuracion_global"

    id: Mapped[str] = mapped_column(String(20), primary_key=True, default="global")

    email_contacto_publico: Mapped[str] = mapped_column(
        String(200), default=EMAIL_CONTACTO_DEFECTO, nullable=False
    )
    horario_atencion: Mapped[str] = mapped_column(
        String(300), default=HORARIO_ATENCION_DEFECTO, nullable=False
    )
    zona_cobertura: Mapped[str] = mapped_column(
        String(300), default=ZONA_COBERTURA_DEFECTO, nullable=False
    )
    tiempo_respuesta_cotizacion: Mapped[str] = mapped_column(
        String(300), default=TIEMPO_RESPUESTA_COTIZACION_DEFECTO, nullable=False
    )

    #: Cupos diarios de las dos funciones de IA del cotizador (análisis de
    #: imagen en apps/web y generación de diseño en apps/api); 0 las deshabilita.
    limite_intentos_ia_cotizador: Mapped[int] = mapped_column(
        Integer, default=LIMITE_INTENTOS_IA_DEFECTO, nullable=False
    )
    limite_intentos_ia_diseno: Mapped[int] = mapped_column(
        Integer, default=LIMITE_INTENTOS_IA_DEFECTO, nullable=False
    )

    #: Umbral sugerido como valor por defecto al crear un ítem nuevo de
    #: inventario en /admin/inventario (cada ítem puede seguir fijando el
    #: propio, este solo cambia el valor con el que parte el formulario).
    umbral_stock_bajo_default_gramos: Mapped[int] = mapped_column(
        Integer, default=UMBRAL_STOCK_BAJO_DEFECTO_GRAMOS, nullable=False
    )

    impresion3d_maquinas: Mapped[list] = mapped_column(
        JSONB, default=lambda: MAQUINAS_DEFECTO, nullable=False
    )
    impresion3d_caracteristicas: Mapped[list] = mapped_column(
        JSONB, default=lambda: CARACTERISTICAS_DEFECTO, nullable=False
    )
    impresion3d_materiales: Mapped[list] = mapped_column(
        JSONB, default=lambda: MATERIALES_DEFECTO, nullable=False
    )
    impresion3d_nota_abs_asa: Mapped[str] = mapped_column(
        Text, default=NOTA_ABS_ASA_DEFECTO, nullable=False
    )

    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)


class PreguntaFrecuente(Base):
    """Preguntas frecuentes del home, editables desde /admin/configuracion/faq
    (dominio MKT). Antes vivían hardcodeadas en components/Faq.tsx."""

    __tablename__ = "preguntas_frecuentes"

    id: Mapped[UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid4)
    pregunta: Mapped[str] = mapped_column(String(300), nullable=False)
    respuesta: Mapped[str] = mapped_column(Text, nullable=False)
    activa: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    orden: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)
