import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, Numeric, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


def _uuid() -> uuid.UUID:
    return uuid.uuid4()


def _now() -> datetime:
    return datetime.now(timezone.utc)


class Oportunidad(Base):
    """Pipeline de oportunidades/cotizaciones del módulo CRM (E03), dominio CRM.
    clienteNombre/Email/Telefono se guardan como texto libre (no FK a
    `clientes`) porque una oportunidad puede nacer de un lead que todavía no
    tiene cuenta en el portal. El historial de cambios de etapa se guarda como
    JSONB (igual que `Submission.datos`) en vez de una tabla hija, por
    simplicidad: es solo de lectura desde el panel, nunca se consulta por
    separado."""

    __tablename__ = "oportunidades"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    titulo: Mapped[str] = mapped_column(String(200), nullable=False)
    cliente_nombre: Mapped[str] = mapped_column(String(200), nullable=False)
    cliente_email: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    cliente_telefono: Mapped[str] = mapped_column(String(30), nullable=False, default="")
    valor_estimado: Mapped[float | None] = mapped_column(Numeric(12, 2), nullable=True)
    origen: Mapped[str] = mapped_column(String(20), nullable=False, default="MANUAL")
    etapa: Mapped[str] = mapped_column(String(20), nullable=False, default="NUEVO")
    historial: Mapped[list[dict]] = mapped_column(JSONB, nullable=False, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class NotaInterna(Base):
    """Notas internas sobre clientes (módulo CRM, E03): visibles solo para
    staff, nunca para el cliente en /mi-cuenta. Dominio CRM."""

    __tablename__ = "notas_internas"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    cliente_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("clientes.id"), nullable=False, index=True
    )
    autor: Mapped[str] = mapped_column(String(120), nullable=False)
    texto: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
