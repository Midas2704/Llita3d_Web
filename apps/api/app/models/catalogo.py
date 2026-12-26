from datetime import datetime, timezone

from sqlalchemy import ARRAY, Boolean, DateTime, Integer, Numeric, String, Text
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
    # Descuento por producto (no confundir con descuento_volumen, que es un
    # texto libre sobre comprar varias unidades): si descuento_pct > 0,
    # precio_desde ya viene calculado como precio_original * (1 - pct/100)
    # para no tener que tocar el cotizador/checkout, que solo lee precio_desde.
    precio_original: Mapped[float | None] = mapped_column(Numeric(12, 2), nullable=True)
    descuento_pct: Mapped[int | None] = mapped_column(Integer, nullable=True)
    descuento_volumen: Mapped[str] = mapped_column(String(300), nullable=False, default="")
    plazo_estimado: Mapped[str] = mapped_column(String(100), nullable=False, default="")
    # Peso de referencia (impreso al 100% de escala) usado por el configurador
    # en vivo de /producto/[slug] para estimar precio según escala elegida.
    # Nullable: sin este dato el configurador no puede estimar y se usa precio_desde tal cual.
    peso_base_gramos: Mapped[int | None] = mapped_column(Integer, nullable=True)
    imagenes: Mapped[list[str]] = mapped_column(ARRAY(String), nullable=False, default=list)
    # Elegido a mano desde /admin/catalogo para la sección "Productos destacados" del home.
    destacado: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    # Ocultar sin borrar: un producto oculto no aparece en la web pública
    # (catálogo, home, cotizador) pero sigue existiendo para /admin/catalogo.
    visible: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    actualizado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)


class CategoriaCatalogo(Base):
    """Categorías del catálogo (/catalogo, /admin/catalogo/categorias),
    administrables por Jefa sin tocar código (antes data/categorias.ts
    estático). Dominio COM. slug es la clave primaria porque productos_catalogo
    y productos_tienda ya guardan categoria_slug como texto libre apuntando
    a este valor."""

    __tablename__ = "categorias_catalogo"

    slug: Mapped[str] = mapped_column(String(80), primary_key=True)
    nombre: Mapped[str] = mapped_column(String(100), nullable=False)
    descripcion: Mapped[str] = mapped_column(Text, nullable=False, default="")
    orden: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    activa: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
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
    precio_original: Mapped[float | None] = mapped_column(Numeric(12, 2), nullable=True)
    descuento_pct: Mapped[int | None] = mapped_column(Integer, nullable=True)
    estado: Mapped[str] = mapped_column(String(20), nullable=False, default="DISPONIBLE")
    stock: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    imagen: Mapped[str | None] = mapped_column(String(500), nullable=True)
    # Ocultar sin borrar: igual que en ProductoCatalogo, independiente del estado.
    visible: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
