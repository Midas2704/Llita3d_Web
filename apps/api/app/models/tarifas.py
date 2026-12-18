import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Integer, Numeric, String, Text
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
