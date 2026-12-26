import uuid
from datetime import datetime, timezone

from sqlalchemy import ARRAY, Boolean, DateTime, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _uuid() -> uuid.UUID:
    return uuid.uuid4()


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


class PreguntaProducto(Base):
    """Preguntas y respuestas públicas en la ficha de producto (como el Q&A de
    Amazon): cualquiera pregunta sin login en /producto/[slug], el equipo
    responde desde /admin/preguntas y la respuesta queda visible para todos.
    Pensado para reducir preguntas repetitivas por WhatsApp. Dominio COM."""

    __tablename__ = "preguntas_producto"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    producto_slug: Mapped[str] = mapped_column(
        String(160), ForeignKey("productos_catalogo.slug"), nullable=False, index=True
    )
    cliente_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("clientes.id"), nullable=True
    )
    # Nombre con el que firma la pregunta quien no está autenticado como cliente.
    nombre_preguntador: Mapped[str | None] = mapped_column(String(120), nullable=True)
    pregunta: Mapped[str] = mapped_column(Text, nullable=False)
    respuesta: Mapped[str | None] = mapped_column(Text, nullable=True)
    respondido_por_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), nullable=True
    )
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    respondido_en: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # Ocultar sin borrar: una pregunta oculta no aparece en la ficha pública,
    # pero sigue viéndose en /admin/preguntas.
    visible: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
