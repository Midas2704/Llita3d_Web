import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


def _uuid() -> uuid.UUID:
    return uuid.uuid4()


def _now() -> datetime:
    return datetime.now(timezone.utc)


class ArticuloBlog(Base):
    """Artículos de /blog (contenido SEO tipo guías), dominio MKT.
    Administrables desde /admin/blog sin tocar código."""

    __tablename__ = "articulos_blog"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    titulo: Mapped[str] = mapped_column(String(200), nullable=False)
    slug: Mapped[str] = mapped_column(String(200), unique=True, nullable=False, index=True)
    resumen: Mapped[str] = mapped_column(String(300), nullable=False, default="")
    contenido: Mapped[str] = mapped_column(Text, nullable=False, default="")
    imagen_destacada: Mapped[str] = mapped_column(Text, nullable=False, default="")
    publicado: Mapped[bool] = mapped_column(Boolean, default=False)
    orden: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)
