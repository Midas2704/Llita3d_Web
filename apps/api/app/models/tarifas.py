import enum
import uuid
from datetime import date, datetime, timezone

from sqlalchemy import Boolean, Date, DateTime, Enum, Integer, Numeric, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


def _uuid() -> uuid.UUID:
    return uuid.uuid4()


def _now() -> datetime:
    return datetime.now(timezone.utc)


class TarifaBase(Base):
    """Tarifa base personalizada por categoría, gestionable desde
    /admin/tarifas. Dominio COM. La categoría y la unidad son texto libre
    para que Jefa pueda crear categorías nuevas sin tocar código. precio_min
    y precio_max permiten un precio fijo (ambos iguales) o un rango."""

    __tablename__ = "tarifas_base"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    categoria: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    descripcion: Mapped[str] = mapped_column(Text, nullable=False, default="")
    precio_min: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    precio_max: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    cantidad_min: Mapped[int | None] = mapped_column(Integer, nullable=True)
    cantidad_max: Mapped[int | None] = mapped_column(Integer, nullable=True)
    unidad: Mapped[str] = mapped_column(String(40), nullable=False)
    condicion: Mapped[str] = mapped_column(Text, nullable=False, default="")
    activa: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    orden: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)


class TipoTarifaDinamica(str, enum.Enum):
    """PLAZO_ENTREGA: recargo si faltan pocos días para la fecha de entrega
    pedida. CAPACIDAD_SEMANA: recargo si la semana de entrega ya tiene mucha
    carga agendada (piezas de OrdenTaller activas esa semana + las que pide
    este pedido). FECHA_FESTIVA: recargo si la entrega cae en una ventana de
    fechas festivas (Navidad, Fiestas Patrias, etc.)."""

    PLAZO_ENTREGA = "PLAZO_ENTREGA"
    CAPACIDAD_SEMANA = "CAPACIDAD_SEMANA"
    FECHA_FESTIVA = "FECHA_FESTIVA"


class TarifaDinamica(Base):
    """Regla de recargo dinámico, gestionable desde
    /admin/configuracion/tarifas-dinamicas. Dominio COM. Cada fila es una
    sola regla; varias reglas pueden aplicar a la vez (se combinan, tomando
    el recargo más alto dentro de cada `tipo` y sumando entre tipos
    distintos, ver app.api.v1.tarifas_dinamicas.calcular_recargo)."""

    __tablename__ = "tarifas_dinamicas"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    nombre: Mapped[str] = mapped_column(String(120), nullable=False)
    tipo: Mapped[TipoTarifaDinamica] = mapped_column(
        Enum(TipoTarifaDinamica, name="tipo_tarifa_dinamica"), nullable=False, index=True
    )
    activo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    recargo_pct: Mapped[float] = mapped_column(Numeric(5, 2), nullable=False)
    # Solo para PLAZO_ENTREGA: aplica si quedan <= dias_maximo días hasta la entrega.
    dias_maximo: Mapped[int | None] = mapped_column(Integer, nullable=True)
    # Solo para CAPACIDAD_SEMANA: aplica si la semana de entrega acumula >= piezas_minimo piezas.
    piezas_minimo: Mapped[int | None] = mapped_column(Integer, nullable=True)
    # Solo para FECHA_FESTIVA: aplica si la fecha de entrega (o hoy, si no se indicó) cae en este rango.
    fecha_inicio: Mapped[date | None] = mapped_column(Date, nullable=True)
    fecha_fin: Mapped[date | None] = mapped_column(Date, nullable=True)
    aplica_a_tienda: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    aplica_a_cotizador: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )
