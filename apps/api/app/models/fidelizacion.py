import enum
import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


def _uuid() -> uuid.UUID:
    return uuid.uuid4()


def _now() -> datetime:
    return datetime.now(timezone.utc)


class TipoRecompensaFidelizacion(str, enum.Enum):
    DESCUENTO_10PCT = "DESCUENTO_10PCT"
    DESCUENTO_20PCT = "DESCUENTO_20PCT"
    ENVIO_GRATIS = "ENVIO_GRATIS"
    MATERIAL_PREMIUM = "MATERIAL_PREMIUM"
    PERSONALIZADO = "PERSONALIZADO"


SELLOS_PARA_RECOMPENSA_DEFAULT = 10
DESCRIPCION_RECOMPENSA_DEFAULT = "10% de descuento en tu próximo pedido"


class ConfigFidelizacion(Base):
    """Fila única ("global") con la configuración del programa de tarjeta de
    fidelización (sellos por compra), editable desde /admin/fidelizacion."""

    __tablename__ = "config_tarjeta_fidelizacion"

    id: Mapped[str] = mapped_column(String(20), primary_key=True, default="global")
    activa: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    sellos_para_recompensa: Mapped[int] = mapped_column(
        Integer, nullable=False, default=SELLOS_PARA_RECOMPENSA_DEFAULT
    )
    tipo_recompensa: Mapped[TipoRecompensaFidelizacion] = mapped_column(
        Enum(TipoRecompensaFidelizacion, name="tipo_recompensa_fidelizacion"),
        nullable=False,
        default=TipoRecompensaFidelizacion.DESCUENTO_10PCT,
    )
    descripcion_recompensa: Mapped[str] = mapped_column(
        Text, nullable=False, default=DESCRIPCION_RECOMPENSA_DEFAULT
    )
    mostrar_progreso_publico: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    actualizado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)


class TarjetaFidelizacion(Base):
    """Tarjeta de sellos de un cliente (una por cliente), creada al
    acreditarse su primer sello (ver app.services.fidelizacion)."""

    __tablename__ = "tarjetas_fidelizacion"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    cliente_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("clientes.id"), nullable=False, unique=True, index=True
    )
    sellos_actuales: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    sellos_para_recompensa: Mapped[int] = mapped_column(
        Integer, nullable=False, default=SELLOS_PARA_RECOMPENSA_DEFAULT
    )
    recompensas_ganadas: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    recompensas_canjeadas: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    activa: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    actualizado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)

    cliente: Mapped["Cliente"] = relationship(back_populates="tarjeta_fidelizacion")  # noqa: F821
    sellos: Mapped[list["SelloTarjeta"]] = relationship(
        back_populates="tarjeta", order_by="SelloTarjeta.sello_numero", cascade="all, delete-orphan"
    )
    recompensas: Mapped[list["RecompensaTarjeta"]] = relationship(
        back_populates="tarjeta", order_by="RecompensaTarjeta.numero_recompensa", cascade="all, delete-orphan"
    )


class SelloTarjeta(Base):
    """Historial de sellos acreditados. Único por pedido (idempotente: un
    pedido entregado nunca acredita más de un sello)."""

    __tablename__ = "sellos_tarjeta"
    __table_args__ = (UniqueConstraint("pedido_id", name="uq_sello_tarjeta_pedido"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    tarjeta_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("tarjetas_fidelizacion.id"), nullable=False, index=True
    )
    pedido_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("pedidos.id"), nullable=False)
    sello_numero: Mapped[int] = mapped_column(Integer, nullable=False)
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)

    tarjeta: Mapped[TarjetaFidelizacion] = relationship(back_populates="sellos")


class RecompensaTarjeta(Base):
    """Recompensa ganada al completar la tarjeta (ver SELLOS_PARA_RECOMPENSA
    en ConfigFidelizacion/TarjetaFidelizacion). Se canjea manualmente desde
    /admin/fidelizacion, o automáticamente si se asocia a un pedido."""

    __tablename__ = "recompensas_tarjeta"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    tarjeta_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("tarjetas_fidelizacion.id"), nullable=False, index=True
    )
    numero_recompensa: Mapped[int] = mapped_column(Integer, nullable=False)
    tipo: Mapped[TipoRecompensaFidelizacion] = mapped_column(
        Enum(TipoRecompensaFidelizacion, name="tipo_recompensa_fidelizacion"), nullable=False
    )
    descripcion: Mapped[str] = mapped_column(Text, nullable=False)
    canjeada: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    pedido_canje_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("pedidos.id"), nullable=True
    )
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    canjeada_en: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    tarjeta: Mapped[TarjetaFidelizacion] = relationship(back_populates="recompensas")
