import uuid
from datetime import date, datetime, timezone

from sqlalchemy import Boolean, Date, DateTime, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


def _uuid() -> uuid.UUID:
    return uuid.uuid4()


def _now() -> datetime:
    return datetime.now(timezone.utc)


class Evento(Base):
    """Feria/evento en el que Llita.3D ha estado o va a estar, gestionable
    desde /admin/eventos. Dominio MKT, mismo patrón que TrabajoPortafolio.

    `tipo` es texto libre validado en Pydantic (PASADO/PROXIMO), no enum
    nativo de Postgres, siguiendo el mismo criterio que el resto de los
    dominios nuevos (ver nota de deuda técnica de PR #27). `galeria` guarda
    la lista de fotos adicionales como JSONB (igual que el historial de
    otros dominios) en vez de una tabla hija, por simplicidad."""

    __tablename__ = "eventos"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    titulo: Mapped[str] = mapped_column(String(200), nullable=False)
    descripcion: Mapped[str] = mapped_column(Text, default="")
    tipo: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    fecha_inicio: Mapped[date] = mapped_column(Date, nullable=False)
    fecha_fin: Mapped[date | None] = mapped_column(Date, default=None)
    lugar: Mapped[str] = mapped_column(String(200), default="")
    foto_portada_url: Mapped[str | None] = mapped_column(String(500), default=None)
    galeria: Mapped[list[dict]] = mapped_column(JSONB, nullable=False, default=list)
    video_url: Mapped[str | None] = mapped_column(String(500), default=None)
    destacado: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    visible: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    orden: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)
