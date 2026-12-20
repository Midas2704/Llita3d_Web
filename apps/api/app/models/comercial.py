import enum
import uuid
from datetime import datetime, timezone

from sqlalchemy import CheckConstraint, DateTime, Enum, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


def _uuid() -> uuid.UUID:
    return uuid.uuid4()


def _now() -> datetime:
    return datetime.now(timezone.utc)


class EstadoPedido(str, enum.Enum):
    SOLICITADO = "SOLICITADO"
    EN_COTIZACION = "EN_COTIZACION"
    COTIZADO = "COTIZADO"
    RECHAZADO = "RECHAZADO"
    PENDIENTE_PAGO = "PENDIENTE_PAGO"
    PAGADO = "PAGADO"
    EN_PRODUCCION = "EN_PRODUCCION"
    LISTO = "LISTO"
    ENTREGADO = "ENTREGADO"
    CANCELADO = "CANCELADO"


class MetodoPago(str, enum.Enum):
    TRANSFERENCIA = "TRANSFERENCIA"
    WEBPAY = "WEBPAY"
    MERCADOPAGO = "MERCADOPAGO"
    FLOW = "FLOW"


# TRANSFERENCIA siempre está disponible. MERCADOPAGO y FLOW dependen de que
# haya credenciales configuradas (ver app.core.config.settings) y se evalúan
# en tiempo de ejecución en el router de pedidos, no acá.
METODOS_PAGO_HABILITADOS = {MetodoPago.TRANSFERENCIA}

# Los precios del catálogo ya incluyen la comisión de pasarela (Mercado
# Pago/Flow cobran ~3.5% por transacción). Pagar por transferencia evita esa
# comisión, así que se traspasa como descuento al cliente en vez de guardarla
# como margen extra. No es IVA (eso depende de que el negocio esté habilitado
# para emitir boletas/facturas, regla de negocio aún pendiente): es
# simplemente el costo de la pasarela, visible solo en los métodos que la usan.
DESCUENTO_TRANSFERENCIA = 0.035


class ConfiguracionPagos(Base):
    """Fila única (id="global") con el % de descuento por transferencia,
    editable desde /admin/configuracion/pagos (antes era la constante
    DESCUENTO_TRANSFERENCIA de más arriba, que ahora solo queda como
    valor por defecto al sembrar la fila en la migración)."""

    __tablename__ = "configuracion_pagos"

    id: Mapped[str] = mapped_column(String(20), primary_key=True, default="global")
    descuento_transferencia_pct: Mapped[float] = mapped_column(Numeric(5, 4), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)


class TipoSubmission(str, enum.Enum):
    SOLICITUD_COTIZACION = "SOLICITUD_COTIZACION"
    CONTACTO = "CONTACTO"


class Cliente(Base):
    """Cuentas de clientes del portal (/mi-cuenta), dominio CLI. Separadas de
    `User` (staff/RBAC, dominio ADM): un cliente nunca tiene roles internos."""

    __tablename__ = "clientes"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    nombre: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    telefono: Mapped[str] = mapped_column(String(30), default="")
    direccion: Mapped[str] = mapped_column(String(200), default="")
    is_active: Mapped[bool] = mapped_column(default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)

    pedidos: Mapped[list["Pedido"]] = relationship(back_populates="cliente")


class TokenRecuperacionPassword(Base):
    """Token de un solo uso para el flujo "olvidé mi contraseña" de clientes.
    Se guarda el hash SHA-256 del token (app.core.security.hash_token),
    nunca el valor en texto plano que recibe el cliente por email."""

    __tablename__ = "tokens_recuperacion_password"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    cliente_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("clientes.id"), nullable=False, index=True
    )
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    expira_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    usado_en: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class Pedido(Base):
    __tablename__ = "pedidos"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    referencia: Mapped[str] = mapped_column(String(40), unique=True, nullable=False, index=True)
    cliente_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("clientes.id"), nullable=False
    )
    producto_slug: Mapped[str] = mapped_column(String(120), nullable=False)
    producto_nombre: Mapped[str] = mapped_column(String(200), nullable=False)
    cantidad: Mapped[int] = mapped_column(Integer, nullable=False)
    estado: Mapped[EstadoPedido] = mapped_column(
        Enum(EstadoPedido, name="estado_pedido"), default=EstadoPedido.SOLICITADO, nullable=False
    )
    total: Mapped[float | None] = mapped_column(Numeric(12, 2), nullable=True)
    region_envio: Mapped[str | None] = mapped_column(String(80), nullable=True)
    costo_envio: Mapped[float | None] = mapped_column(Numeric(12, 2), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)

    cliente: Mapped[Cliente] = relationship(back_populates="pedidos")
    historial: Mapped[list["EventoHistorialPedido"]] = relationship(
        back_populates="pedido", order_by="EventoHistorialPedido.fecha", cascade="all, delete-orphan"
    )
    pago: Mapped["PagoPedido | None"] = relationship(
        back_populates="pedido", uselist=False, cascade="all, delete-orphan"
    )
    calificacion: Mapped["CalificacionPedido | None"] = relationship(
        back_populates="pedido", uselist=False, cascade="all, delete-orphan"
    )
    items: Mapped[list["ItemPedido"]] = relationship(
        back_populates="pedido", order_by="ItemPedido.id", cascade="all, delete-orphan"
    )


class ItemPedido(Base):
    """Desglose de un pedido con más de un producto, creado desde el carrito
    de /tienda (ver POST /pedidos/compra-carrito). producto_slug/producto_nombre
    /cantidad/total en Pedido siguen siendo un resumen agregado (para no romper
    las vistas que ya existían con un solo producto por pedido); el detalle por
    producto vive acá."""

    __tablename__ = "items_pedido"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    pedido_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("pedidos.id"), nullable=False)
    producto_slug: Mapped[str] = mapped_column(String(120), nullable=False)
    producto_nombre: Mapped[str] = mapped_column(String(200), nullable=False)
    cantidad: Mapped[int] = mapped_column(Integer, nullable=False)
    precio_unitario: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    subtotal: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)

    pedido: Mapped[Pedido] = relationship(back_populates="items")


class EventoHistorialPedido(Base):
    __tablename__ = "eventos_historial_pedido"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    pedido_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("pedidos.id"), nullable=False)
    estado: Mapped[EstadoPedido] = mapped_column(Enum(EstadoPedido, name="estado_pedido"), nullable=False)
    fecha: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    nota: Mapped[str | None] = mapped_column(String(500), nullable=True)

    pedido: Mapped[Pedido] = relationship(back_populates="historial")


class PagoPedido(Base):
    __tablename__ = "pagos_pedido"

    pedido_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("pedidos.id"), primary_key=True
    )
    metodo: Mapped[MetodoPago] = mapped_column(Enum(MetodoPago, name="metodo_pago"), nullable=False)
    monto: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    referencia: Mapped[str] = mapped_column(String(60), nullable=False)
    instrucciones: Mapped[str] = mapped_column(Text, nullable=False)
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    confirmado_en: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    nota_confirmacion: Mapped[str | None] = mapped_column(String(500), nullable=True)

    pedido: Mapped[Pedido] = relationship(back_populates="pago")


class CalificacionPedido(Base):
    """Calificación (1-5 estrellas + comentario opcional) que el cliente deja
    al recibir un pedido (estado ENTREGADO). Una por pedido."""

    __tablename__ = "calificaciones_pedido"
    __table_args__ = (CheckConstraint("estrellas BETWEEN 1 AND 5", name="ck_calificacion_estrellas"),)

    pedido_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("pedidos.id"), primary_key=True
    )
    estrellas: Mapped[int] = mapped_column(Integer, nullable=False)
    comentario: Mapped[str | None] = mapped_column(String(500), nullable=True)
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)

    pedido: Mapped[Pedido] = relationship(back_populates="calificacion")


class Submission(Base):
    """Solicitudes de cotización (SOL-xxxx) y mensajes de contacto (CTC-xxxx)
    recibidos desde la web pública, antes de que un COMERCIAL los convierta en
    pedido/oportunidad de forma manual. Dominio COM/CRM."""

    __tablename__ = "submissions"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    tipo: Mapped[TipoSubmission] = mapped_column(Enum(TipoSubmission, name="tipo_submission"), nullable=False)
    referencia: Mapped[str] = mapped_column(String(40), unique=True, nullable=False, index=True)
    datos: Mapped[dict] = mapped_column(JSONB, nullable=False)
    recibido_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
