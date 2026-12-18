from datetime import datetime, timezone

from sqlalchemy import ARRAY, DateTime, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


def _now() -> datetime:
    return datetime.now(timezone.utc)


class ProductoCatalogo(Base):
    """Catálogo de productos a pedido/cotización (/catalogo, /admin/catalogo).
    Dominio COM. slug es la clave primaria porque así lo usa todo el frontend
    (ficha de producto, filtro por categoría) desde antes de este backend."""

    __tablename__ = "productos_catalogo"

    slug: Mapped[str] = mapped_column(String(160), primary_key=True)
    nombre: Mapped[str] = mapped_column(String(200), nullable=False)
    categoria_slug: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    descripcion: Mapped[str] = mapped_column(Text, nullable=False, default="")
    especificaciones: Mapped[list[str]] = mapped_column(ARRAY(String), nullable=False, default=list)
    personalizacion: Mapped[list[str]] = mapped_column(ARRAY(String), nullable=False, default=list)
    colores: Mapped[list[str]] = mapped_column(ARRAY(String), nullable=False, default=list)
    precio_desde: Mapped[int] = mapped_column(Integer, nullable=False)
    descuento_volumen: Mapped[str] = mapped_column(String(300), nullable=False, default="")
    plazo_estimado: Mapped[str] = mapped_column(String(100), nullable=False, default="")
    imagenes: Mapped[list[str]] = mapped_column(ARRAY(String), nullable=False, default=list)
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    actualizado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)


class ProductoTienda(Base):
    """Productos de compra inmediata (/tienda, /admin/tienda, PR #24): trabajos
    ya hechos con precio/stock fijos, a diferencia del catálogo (a pedido).
    Dominio COM. Clave primaria generada por la app (mismo formato `tienda-*`
    que antes generaba lib/tienda.ts) para no tener que migrar ids existentes
    y mantener la firma de las funciones de lib/tienda.ts sin cambios."""

    __tablename__ = "productos_tienda"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    nombre: Mapped[str] = mapped_column(String(200), nullable=False)
    descripcion: Mapped[str] = mapped_column(Text, nullable=False, default="")
    categoria_slug: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    precio: Mapped[int] = mapped_column(Integer, nullable=False)
    estado: Mapped[str] = mapped_column(String(20), nullable=False, default="DISPONIBLE")
    stock: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    imagen: Mapped[str | None] = mapped_column(String(500), nullable=True)
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
