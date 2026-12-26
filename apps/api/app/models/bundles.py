import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


def _uuid() -> uuid.UUID:
    return uuid.uuid4()


def _now() -> datetime:
    return datetime.now(timezone.utc)


class Bundle(Base):
    """Pack/bundle temático (/tienda, /admin/bundles): agrupa 2+ productos ya
    existentes del catálogo o la tienda en un solo ítem comprable, con un
    precio especial fijo. Dominio COM. Se compra igual que un producto de
    tienda (mismo endpoint POST /pedidos/compra-directa), con su propio stock
    independiente del stock de los productos que agrupa."""

    __tablename__ = "bundles"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    nombre: Mapped[str] = mapped_column(String(200), nullable=False)
    descripcion: Mapped[str] = mapped_column(Text, nullable=False, default="")
    imagen: Mapped[str | None] = mapped_column(String(500), nullable=True)
    precio: Mapped[int] = mapped_column(Integer, nullable=False)
    estado: Mapped[str] = mapped_column(String(20), nullable=False, default="DISPONIBLE")
    stock: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    # Ocultar sin borrar: igual que ProductoCatalogo/ProductoTienda.
    visible: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    actualizado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)

    items: Mapped[list["BundleItem"]] = relationship(
        back_populates="bundle", order_by="BundleItem.id", cascade="all, delete-orphan"
    )


class BundleItem(Base):
    """Un producto incluido dentro de un bundle. producto_tipo distingue si
    producto_id es un slug de productos_catalogo o un id de productos_tienda.
    nombre/precio_unitario quedan guardados aquí como snapshot al armar el
    bundle (no referencian en vivo el catálogo/tienda), para que el precio
    normal mostrado ("ahorras $X") no cambie si el producto original cambia
    de precio después."""

    __tablename__ = "bundle_items"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    bundle_id: Mapped[str] = mapped_column(String(40), ForeignKey("bundles.id"), nullable=False)
    producto_tipo: Mapped[str] = mapped_column(String(20), nullable=False)
    producto_id: Mapped[str] = mapped_column(String(160), nullable=False)
    producto_nombre: Mapped[str] = mapped_column(String(200), nullable=False)
    precio_unitario: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    cantidad: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    bundle: Mapped[Bundle] = relationship(back_populates="items")
