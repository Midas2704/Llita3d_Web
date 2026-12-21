import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, ForeignKey, Numeric, String
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


def _uuid() -> uuid.UUID:
    return uuid.uuid4()


def _now() -> datetime:
    return datetime.now(timezone.utc)


class Envio(Base):
    """Envío de un pedido (módulo Logística, E07), dominio LOG. Sin
    integración real con transportistas: el tracking se registra a mano. El
    historial de estados se guarda como JSONB (mismo criterio que
    Oportunidad.historial y OrdenTaller.historial)."""

    __tablename__ = "envios"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    pedido_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("pedidos.id"), nullable=False, unique=True, index=True
    )
    pedido_referencia: Mapped[str] = mapped_column(String(40), nullable=False)
    transportista: Mapped[str | None] = mapped_column(String(120), nullable=True)
    tracking: Mapped[str | None] = mapped_column(String(120), nullable=True)
    estado: Mapped[str] = mapped_column(String(20), nullable=False, default="PREPARANDO")
    historial: Mapped[list[dict]] = mapped_column(JSONB, nullable=False, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class TarifaEnvio(Base):
    """Tarifa de envío por región o comuna, editable desde
    /admin/logistica/tarifas. `region` es texto libre: puede ser una región
    completa (Ej: "Metropolitana") o una comuna específica (Ej:
    "Providencia") cuando Jefa necesita un precio más fino. El checkout del
    cliente (/mi-cuenta/pedidos/[id]/pago) lee las activas para armar el
    selector de envío; "Retiro en taller" no vive acá, se ofrece siempre en
    el frontend con costo 0."""

    __tablename__ = "tarifas_envio"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    region: Mapped[str] = mapped_column(String(80), nullable=False)
    precio: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    activa: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    creada_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
