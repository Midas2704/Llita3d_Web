import enum
import uuid
from datetime import date, datetime, timezone

from sqlalchemy import Boolean, Date, DateTime, Enum, ForeignKey, Integer, Numeric, String
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


def _uuid() -> uuid.UUID:
    return uuid.uuid4()


def _now() -> datetime:
    return datetime.now(timezone.utc)


class MaterialImpresion(str, enum.Enum):
    """Materiales de filamento soportados por el taller (2 Bambu Lab A1).

    Alineado con MATERIALES_FILAMENTO en apps/web/lib/estadosInventario.ts
    (módulo Inventario, E04). Sin cámara cerrada no se trabaja ABS/ASA en
    producción real, pero se deja el material declarado para no romper el
    selector si se usa un filamento ABS aislado como excepción.
    """

    PLA = "PLA"
    PETG = "PETG"
    TPU = "TPU"
    ABS = "ABS"
    OTRO = "OTRO"


class ConfiguracionPrecioMaterial(Base):
    """Precio por gramo configurable de cada material, usado por la
    calculadora de precio del panel admin (/admin/calculadora). Dominio PRO."""

    __tablename__ = "configuraciones_precio_material"

    material: Mapped[MaterialImpresion] = mapped_column(
        Enum(MaterialImpresion, name="material_impresion"), primary_key=True
    )
    precio_gramo_clp: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)


class ParametrosCalculadora(Base):
    """Fila única con los parámetros globales de costo (máquina/electricidad/
    overhead) de la calculadora de precio. Dominio PRO."""

    __tablename__ = "parametros_calculadora"

    id: Mapped[str] = mapped_column(String(20), primary_key=True, default="global")
    costo_hora_maquina_clp: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    costo_kwh_clp: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    potencia_maquina_kw: Mapped[float] = mapped_column(Numeric(6, 3), nullable=False)
    overhead_pct: Mapped[float] = mapped_column(Numeric(5, 2), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)


class OrdenTaller(Base):
    """Orden de producción del taller (E04): impresión de un pedido en una de
    las 2 Bambu Lab A1. Dominio PRO. El historial de estados y la cola por
    impresora (prioridad/fecha de entrega) vienen de PR #21; se guardan igual
    que antes, salvo el historial que pasa de array en archivo a JSONB (mismo
    criterio que Oportunidad.historial: solo de lectura, no se consulta aparte)."""

    __tablename__ = "ordenes_taller"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    pedido_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), nullable=True, index=True)
    pedido_referencia: Mapped[str | None] = mapped_column(String(40), nullable=True)
    producto_nombre: Mapped[str] = mapped_column(String(200), nullable=False)
    cantidad: Mapped[int] = mapped_column(Integer, nullable=False)
    estado: Mapped[str] = mapped_column(String(20), nullable=False, default="EN_COLA")
    impresora: Mapped[str | None] = mapped_column(String(40), nullable=True)
    material_usado: Mapped[str | None] = mapped_column(String(120), nullable=True)
    gramos_usados: Mapped[float | None] = mapped_column(Numeric(10, 2), nullable=True)
    fecha_entrega_estimada: Mapped[date | None] = mapped_column(Date, nullable=True)
    tiempo_estimado_horas: Mapped[float | None] = mapped_column(Numeric(6, 2), nullable=True)
    hora_inicio_impresion: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    prioridad: Mapped[int | None] = mapped_column(Integer, nullable=True)
    historial: Mapped[list[dict]] = mapped_column(JSONB, nullable=False, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class ItemInventario(Base):
    """Bobina de filamento del inventario del taller (E04), dominio INV."""

    __tablename__ = "items_inventario"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    nombre: Mapped[str] = mapped_column(String(120), nullable=False)
    color: Mapped[str] = mapped_column(String(60), nullable=False)
    color_hex: Mapped[str] = mapped_column(String(7), nullable=False, default="#000000")
    marca: Mapped[str] = mapped_column(String(80), nullable=False, default="")
    material: Mapped[MaterialImpresion] = mapped_column(
        Enum(MaterialImpresion, name="material_impresion"), nullable=False
    )
    cantidad_gramos: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    stock_minimo_gramos: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    actualizado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)


class TipoMovimientoStockFigura(str, enum.Enum):
    ENTRADA = "ENTRADA"
    SALIDA = "SALIDA"
    AJUSTE = "AJUSTE"
    DANO = "DANO"


class StockFigura(Base):
    """Stock de figuras/piezas físicas ya impresas que Jefa mantiene de
    antemano (p.ej. "15 medallas simples listas"), dominio INV. Distinto del
    stock de /tienda (para venta, con precio) y del inventario de filamento
    (materia prima, ItemInventario)."""

    __tablename__ = "stock_figuras"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    nombre: Mapped[str] = mapped_column(String(120), nullable=False)
    descripcion: Mapped[str] = mapped_column(String(500), nullable=False, default="")
    categoria: Mapped[str] = mapped_column(String(80), nullable=False, default="")
    material: Mapped[str] = mapped_column(String(20), nullable=False, default="PLA")
    color: Mapped[str] = mapped_column(String(60), nullable=False, default="")
    cantidad_disponible: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    cantidad_en_proceso: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    cantidad_danada: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    costo_unitario: Mapped[float | None] = mapped_column(Numeric(12, 2), nullable=True)
    foto_url: Mapped[str | None] = mapped_column(String(300), nullable=True)
    notas: Mapped[str] = mapped_column(String(1000), nullable=False, default="")
    activo: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    actualizado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)

    movimientos: Mapped[list["MovimientoStockFigura"]] = relationship(
        back_populates="figura",
        order_by="MovimientoStockFigura.creado_en.desc()",
        cascade="all, delete-orphan",
    )


class MovimientoStockFigura(Base):
    """Historial de entradas/salidas/ajustes/daños de una figura en stock."""

    __tablename__ = "movimientos_stock_figuras"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    figura_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("stock_figuras.id", ondelete="CASCADE"), nullable=False
    )
    tipo: Mapped[TipoMovimientoStockFigura] = mapped_column(
        Enum(
            TipoMovimientoStockFigura,
            name="tipo_movimiento_stock_figura",
            values_callable=lambda enum_cls: [e.value for e in enum_cls],
            native_enum=False,
            length=20,
        ),
        nullable=False,
    )
    cantidad: Mapped[int] = mapped_column(Integer, nullable=False)
    motivo: Mapped[str] = mapped_column(String(300), nullable=False, default="")
    pedido_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("pedidos.id"), nullable=True
    )
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)

    figura: Mapped[StockFigura] = relationship(back_populates="movimientos")
