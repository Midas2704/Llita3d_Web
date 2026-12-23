import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


def _uuid() -> uuid.UUID:
    return uuid.uuid4()


def _now() -> datetime:
    return datetime.now(timezone.utc)


class Drop(Base):
    """Drop semanal de edición limitada (pedido de Jefa, 23 dic 2026): pieza
    en tiraje limitado con fecha de lanzamiento y stock contado, administrada
    desde /admin/drops. Dominio COM. Implementado completo pero DESACTIVADO
    por defecto (activo=False): el sitio público solo muestra un drop si
    Jefa lo activa a mano, una vez que tenga público. Solo puede haber un
    drop con activo=True a la vez (se valida en el router, no acá)."""

    __tablename__ = "drops"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    titulo: Mapped[str] = mapped_column(String(200), nullable=False)
    descripcion: Mapped[str] = mapped_column(Text, nullable=False, default="")
    foto_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    precio: Mapped[int] = mapped_column(Integer, nullable=False)
    unidades_disponibles: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    unidades_vendidas: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    fecha_lanzamiento: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    activo: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    # Opcional: vincular el drop a un producto ya existente de /tienda (p.ej.
    # para reutilizar su ficha). Nullable porque el drop puede ser una pieza
    # exclusiva que no vive en la tienda normal.
    producto_tienda_id: Mapped[str | None] = mapped_column(
        String(40), ForeignKey("productos_tienda.id"), nullable=True
    )
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    actualizado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)
