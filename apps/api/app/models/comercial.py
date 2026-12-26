import enum
import random
import string
import uuid
from datetime import date, datetime, timezone

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


def _uuid() -> uuid.UUID:
    return uuid.uuid4()


def _now() -> datetime:
    return datetime.now(timezone.utc)


def generar_codigo_referido_aleatorio() -> str:
    sufijo = "".join(random.choices(string.ascii_uppercase + string.digits, k=6))
    return f"LLITA-{sufijo}"


# % de descuento que gana un cliente nuevo al comprar usando un código de
# referido válido (ver POST /pedidos/compra-directa y /compra-carrito). Solo
# se aplica una vez por cliente referido (ver ReferidoDescuento).
DESCUENTO_REFERIDO_PCT = 0.05


class EstadoPedido(str, enum.Enum):
    SOLICITADO = "SOLICITADO"
    EN_COTIZACION = "EN_COTIZACION"
    COTIZADO = "COTIZADO"
    RECHAZADO = "RECHAZADO"
    PENDIENTE_PAGO = "PENDIENTE_PAGO"
    PAGADO = "PAGADO"
    # Pedidos personalizados (origen=PERSONALIZADO) pagan en 2 etapas: el
    # adelanto los deja en PAGADO_PARCIALMENTE (sigue el mismo camino que
    # PAGADO hacia producción) y el saldo, pagado recién al llegar a
    # ENTREGADO, los deja en PAGADO_COMPLETO. PAGADO sigue siendo el estado
    # de un pago 100% (tienda/compra directa, origen=TIENDA).
    PAGADO_PARCIALMENTE = "PAGADO_PARCIALMENTE"
    PAGADO_COMPLETO = "PAGADO_COMPLETO"
    EN_PRODUCCION = "EN_PRODUCCION"
    LISTO = "LISTO"
    ENTREGADO = "ENTREGADO"
    CANCELADO = "CANCELADO"


class OrigenPedido(str, enum.Enum):
    """De dónde nace el pedido: determina las condiciones de pago (ver
    ConfiguracionPagos). PERSONALIZADO = cotización evaluada por el staff,
    paga en 2 etapas (adelanto + saldo al recibir). TIENDA = compra
    inmediata desde /tienda, paga 100% al momento, sin excepción."""

    PERSONALIZADO = "PERSONALIZADO"
    TIENDA = "TIENDA"


class MetodoPago(str, enum.Enum):
    TRANSFERENCIA = "TRANSFERENCIA"
    WEBPAY = "WEBPAY"
    MERCADOPAGO = "MERCADOPAGO"
    FLOW = "FLOW"


class TipoPago(str, enum.Enum):
    """A qué etapa corresponde un PagoPedido. COMPLETO = pago único (tienda,
    o pedidos personalizados creados antes de esta migración). ADELANTO/SALDO
    = las 2 etapas "normales" de un pedido personalizado pagado desde el
    checkout online. CUOTA = una cuota de un plan de pago en cuotas (ver
    CuotaPedido), ofrecido cuando el total del pedido supera un monto mínimo
    configurable; reemplaza el flujo ADELANTO/SALDO para ese pedido si el
    cliente elige pagar en cuotas. MANUAL = Jefa registra un pago que
    recibió fuera de la plataforma (WhatsApp, transferencia directa), con
    comprobante obligatorio; puede ser cualquier monto, no necesariamente el
    adelanto, el saldo completo o una cuota exacta."""

    COMPLETO = "COMPLETO"
    ADELANTO = "ADELANTO"
    SALDO = "SALDO"
    CUOTA = "CUOTA"
    MANUAL = "MANUAL"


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

# % de adelanto por defecto para pedidos personalizados (editable desde
# /admin/configuracion/pagos). La tienda siempre cobra 100% al momento.
ADELANTO_PEDIDO_PERSONALIZADO_DEFAULT = 0.5

# Pago en cuotas (pedidos grandes): si el total del pedido (con envío) supera
# este monto, el cliente puede elegir pagar en cuotas en vez de completo (o
# en vez del flujo adelanto/saldo normal). Editable desde
# /admin/configuracion/pagos. Son cuotas manuales coordinadas por
# WhatsApp/transferencia, sin integración con cuotas de tarjeta de crédito
# (eso requeriría una pasarela, ver Mercado Pago/Flow).
CUOTAS_MONTO_MINIMO_DEFAULT = 50000
# Tope de cuotas que se le ofrecen al cliente (puede elegir entre 2 y este
# número). Jefa dijo que quiere ofrecer "2 o 3 cuotas", así que el tope por
# defecto es 3.
CUOTAS_MAXIMAS_DEFAULT = 3
DIAS_ENTRE_CUOTAS = 30

TEXTO_CONDICIONES_PAGO_DEFAULT = (
    "Pedidos personalizados: se cobra un adelanto del 50% al aprobar la "
    "cotización. El saldo restante se paga al recibir el producto. "
    "Compras en la tienda: se pagan 100% al momento de la compra."
)


class ConfiguracionPagos(Base):
    """Fila única (id="global") con el % de descuento por transferencia,
    editable desde /admin/configuracion/pagos (antes era la constante
    DESCUENTO_TRANSFERENCIA de más arriba, que ahora solo queda como
    valor por defecto al sembrar la fila en la migración)."""

    __tablename__ = "configuracion_pagos"

    id: Mapped[str] = mapped_column(String(20), primary_key=True, default="global")
    descuento_transferencia_pct: Mapped[float] = mapped_column(Numeric(5, 4), nullable=False)
    # Condiciones de pago de pedidos personalizados (no aplica a /tienda, que
    # siempre paga 100% al momento, ver OrigenPedido). Editable desde
    # /admin/configuracion/pagos.
    adelanto_pedido_personalizado_pct: Mapped[float] = mapped_column(
        Numeric(5, 4), nullable=False, default=ADELANTO_PEDIDO_PERSONALIZADO_DEFAULT
    )
    texto_condiciones_pago: Mapped[str] = mapped_column(
        Text, nullable=False, default=TEXTO_CONDICIONES_PAGO_DEFAULT
    )
    pago_al_recibir_habilitado: Mapped[bool] = mapped_column(default=True)
    # Pago en cuotas para pedidos grandes (ver TipoPago.CUOTA/CuotaPedido más
    # abajo). Aplica a cualquier pedido (personalizado o tienda) cuyo total
    # con envío supere cuotas_monto_minimo, como alternativa al pago
    # completo (o al adelanto/saldo normal, en el caso de personalizados).
    cuotas_habilitado: Mapped[bool] = mapped_column(default=True)
    cuotas_monto_minimo: Mapped[float] = mapped_column(
        Numeric(12, 2), nullable=False, default=CUOTAS_MONTO_MINIMO_DEFAULT
    )
    cuotas_maximas: Mapped[int] = mapped_column(Integer, nullable=False, default=CUOTAS_MAXIMAS_DEFAULT)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)


class TipoSubmission(str, enum.Enum):
    SOLICITUD_COTIZACION = "SOLICITUD_COTIZACION"
    CONTACTO = "CONTACTO"


class TierCliente(Base):
    """Nivel de club/fidelización de cliente (Normal/Club/VIP), dominio CLI.
    El % de descuento se aplica automáticamente en /tienda y el cotizador
    cuando el cliente autenticado no tiene un descuento_personalizado_pct
    propio (ver Cliente.descuento_efectivo_pct)."""

    __tablename__ = "tiers_cliente"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    nombre: Mapped[str] = mapped_column(String(40), unique=True, nullable=False)
    descuento_porcentaje: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    descripcion: Mapped[str] = mapped_column(Text, default="", nullable=False)
    color_badge: Mapped[str] = mapped_column(String(7), default="#2563EB", nullable=False)
    activo: Mapped[bool] = mapped_column(default=True, nullable=False)
    orden: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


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
    email_verificado: Mapped[bool] = mapped_column(default=False)
    token_verificacion_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)
    token_verificacion_expira: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    # Cacheado (ver app.models.puntos.MovimientoPuntos, siempre recalculable
    # sumando el historial): saldo actual de puntos del programa de
    # fidelización, para el ranking de /admin/puntos y para validar canjes
    # en el checkout sin tener que sumar todo el historial cada vez.
    puntos_saldo: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    # Tier de club/fidelización (NULL = "Normal", sin descuento). Asignado a
    # mano por SUPERADMIN/CRM desde la ficha del cliente.
    tier_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("tiers_cliente.id"), nullable=True, index=True
    )
    # Descuento negociado aparte (ej. un club deportivo con precio especial
    # para Jefa): si está definido, manda sobre el % del tier. Ver
    # Cliente.descuento_efectivo_pct.
    descuento_personalizado_pct: Mapped[int | None] = mapped_column(Integer, nullable=True)
    nombre_organizacion: Mapped[str] = mapped_column(String(200), default="", nullable=False)
    # Historial de cambios de tier/descuento, mismo patrón JSONB que
    # Oportunidad.historial (sin tabla hija, por simplicidad).
    tier_historial: Mapped[list[dict]] = mapped_column(JSONB, nullable=False, default=list)

    # Programa de referidos (ver ReferidoDescuento). codigo_referido se
    # genera automáticamente al registrarse (ver clientes.py); referido_por_id
    # queda fijo la primera vez que este cliente usa un código válido de otro
    # cliente, aunque el descuento en sí se aplique recién en una compra.
    codigo_referido: Mapped[str | None] = mapped_column(String(20), unique=True, nullable=True, index=True)
    referido_por_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("clientes.id"), nullable=True
    )

    pedidos: Mapped[list["Pedido"]] = relationship(back_populates="cliente")
    tarjeta_fidelizacion: Mapped["TarjetaFidelizacion | None"] = relationship(  # noqa: F821
        back_populates="cliente", uselist=False
    )
    push_subscriptions: Mapped[list["PushSubscription"]] = relationship(
        back_populates="cliente", cascade="all, delete-orphan"
    )
    tier: Mapped["TierCliente | None"] = relationship()

    @property
    def descuento_efectivo_pct(self) -> int:
        """% de descuento que aplica a este cliente en /tienda y el
        cotizador: el personalizado si está definido, si no el del tier
        (0 si no tiene tier, es decir, Normal)."""
        if self.descuento_personalizado_pct is not None:
            return self.descuento_personalizado_pct
        if self.tier is not None:
            return self.tier.descuento_porcentaje
        return 0


class PushSubscription(Base):
    """Suscripción push del navegador (Web Push API) de un cliente, para
    notificarle cambios de estado de pedido sin depender de email/WhatsApp.
    Un cliente puede tener varias (un dispositivo/navegador por fila);
    `activo=False` cuando el propio navegador reporta que la suscripción ya
    no es válida (410 Gone) en vez de borrarla."""

    __tablename__ = "push_subscriptions"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    cliente_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("clientes.id"), nullable=False, index=True
    )
    endpoint: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    p256dh: Mapped[str] = mapped_column(Text, nullable=False)
    auth: Mapped[str] = mapped_column(Text, nullable=False)
    activo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)

    cliente: Mapped[Cliente] = relationship(back_populates="push_subscriptions")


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


class ItemFavoritoTipo(str, enum.Enum):
    PRODUCTO = "producto"
    TIENDA = "tienda"
    PORTAFOLIO = "portafolio"


class Favorito(Base):
    """Favorito de un cliente registrado sobre un producto del catálogo, un
    producto de la tienda o un trabajo del portafolio. item_id es texto
    porque cada origen usa una clave primaria distinta (slug, id string o
    uuid). Un cliente no puede marcar el mismo item dos veces (índice único)."""

    __tablename__ = "favoritos"
    __table_args__ = (
        UniqueConstraint("cliente_id", "item_tipo", "item_id", name="uq_favoritos_cliente_item"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    cliente_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("clientes.id"), nullable=False, index=True
    )
    item_tipo: Mapped[ItemFavoritoTipo] = mapped_column(
        Enum(ItemFavoritoTipo, name="item_tipo_favorito", values_callable=lambda obj: [e.value for e in obj]),
        nullable=False,
    )
    item_id: Mapped[str] = mapped_column(String(160), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class Pedido(Base):
    __tablename__ = "pedidos"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    referencia: Mapped[str] = mapped_column(String(40), unique=True, nullable=False, index=True)
    # Token público para /pedido/[token]: separado del id para no depender
    # de que el id (usado también en rutas de staff) sea el único secreto.
    token_tracking: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), unique=True, nullable=False, default=_uuid, index=True
    )
    cliente_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("clientes.id"), nullable=False
    )
    producto_slug: Mapped[str] = mapped_column(String(120), nullable=False)
    producto_nombre: Mapped[str] = mapped_column(String(200), nullable=False)
    cantidad: Mapped[int] = mapped_column(Integer, nullable=False)
    estado: Mapped[EstadoPedido] = mapped_column(
        Enum(EstadoPedido, name="estado_pedido"), default=EstadoPedido.SOLICITADO, nullable=False
    )
    origen: Mapped[OrigenPedido] = mapped_column(
        Enum(OrigenPedido, name="origen_pedido"), default=OrigenPedido.PERSONALIZADO, nullable=False
    )
    total: Mapped[float | None] = mapped_column(Numeric(12, 2), nullable=True)
    region_envio: Mapped[str | None] = mapped_column(String(80), nullable=True)
    costo_envio: Mapped[float | None] = mapped_column(Numeric(12, 2), nullable=True)
    # Tarifas dinámicas (ver app.models.tarifas.TarifaDinamica): fecha que el
    # cliente pidió para la entrega (si la indicó) y el recargo que terminó
    # aplicándose sobre `total` por plazo corto/carga de la semana/fecha
    # festiva, con su detalle en texto para mostrarlo en el checkout.
    fecha_entrega_deseada: Mapped[date | None] = mapped_column(Date, nullable=True)
    recargo_dinamico_pct: Mapped[float | None] = mapped_column(Numeric(5, 2), nullable=True)
    recargo_dinamico_detalle: Mapped[str | None] = mapped_column(Text, nullable=True)
    # 0=normal, 1=urgente, 2=crítico. Manual, para desempatar entre pedidos
    # con la misma fecha cuando uno es más complejo/urgente que otro.
    prioridad: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    etiquetas: Mapped[list[str]] = mapped_column(ARRAY(String), default=list, server_default="{}")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)

    cliente: Mapped[Cliente] = relationship(back_populates="pedidos")
    historial: Mapped[list["EventoHistorialPedido"]] = relationship(
        back_populates="pedido", order_by="EventoHistorialPedido.fecha", cascade="all, delete-orphan"
    )
    # Uno o dos pagos: COMPLETO (tienda) o ADELANTO + SALDO (personalizado,
    # ver TipoPago). Nunca hay más de un pago sin confirmar a la vez.
    pagos: Mapped[list["PagoPedido"]] = relationship(
        back_populates="pedido", order_by="PagoPedido.creado_en", cascade="all, delete-orphan"
    )
    calificacion: Mapped["CalificacionPedido | None"] = relationship(
        back_populates="pedido", uselist=False, cascade="all, delete-orphan"
    )
    items: Mapped[list["ItemPedido"]] = relationship(
        back_populates="pedido", order_by="ItemPedido.id", cascade="all, delete-orphan"
    )
    # Plan de pago en cuotas (ver CuotaPedido), vacío si el cliente nunca
    # eligió pagar en cuotas (pedido chico, o pagó completo/adelanto+saldo).
    cuotas: Mapped[list["CuotaPedido"]] = relationship(
        back_populates="pedido", order_by="CuotaPedido.numero", cascade="all, delete-orphan"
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

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    pedido_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("pedidos.id"), nullable=False, index=True
    )
    tipo: Mapped[TipoPago] = mapped_column(
        Enum(TipoPago, name="tipo_pago"), default=TipoPago.COMPLETO, nullable=False
    )
    metodo: Mapped[MetodoPago] = mapped_column(Enum(MetodoPago, name="metodo_pago"), nullable=False)
    # Lo que el cliente efectivamente paga (dólares/pesos reales, usado para
    # ingresos en Finanzas): con transferencia es menor al monto "nominal"
    # por el descuento (ver DESCUENTO_TRANSFERENCIA). monto_saldado es lo
    # que este pago salda contra pedido.total (el monto nominal, sin
    # descuento, para adelanto/saldo/completo; igual a `monto` en pagos
    # manuales, que no tienen descuento): así el saldo pendiente del pedido
    # no queda eternamente abierto por el descuento que la propia Llita.3D
    # decidió asumir.
    monto: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    monto_saldado: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    referencia: Mapped[str] = mapped_column(String(60), nullable=False)
    instrucciones: Mapped[str] = mapped_column(Text, nullable=False)
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    confirmado_en: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    nota_confirmacion: Mapped[str | None] = mapped_column(String(500), nullable=True)
    # Comprobante (captura de pantalla de la transferencia, etc.) que Jefa
    # sube para constatar el pago antes de confirmarlo o registrarlo
    # manualmente. Obligatorio para confirmar un pago (ver pedidos.py);
    # nulo solo en pagos históricos confirmados antes de este requisito.
    comprobante_url: Mapped[str | None] = mapped_column(String(300), nullable=True)

    pedido: Mapped[Pedido] = relationship(back_populates="pagos")


class CuotaPedido(Base):
    """Una cuota de un plan de pago en cuotas (ver ConfiguracionPagos.cuotas_*
    y TipoPago.CUOTA), creado una sola vez cuando el cliente elige pagar un
    pedido grande en 2 o 3 cuotas en vez de completo. `monto` es el monto
    nominal de esta cuota (sin el descuento por transferencia); no se
    guarda "pagada" como columna: se calcula en tiempo de ejecución
    comparando el acumulado de cuotas con lo que el pedido ya tiene pagado
    (ver _siguiente_cuota_pendiente en pedidos.py), igual que ya se hace
    para el adelanto/saldo — así un pago manual o una diferencia de
    redondeo nunca dejan una cuota en un estado inconsistente."""

    __tablename__ = "cuotas_pedido"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    pedido_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("pedidos.id"), nullable=False, index=True
    )
    numero: Mapped[int] = mapped_column(Integer, nullable=False)
    monto: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    vencimiento: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)

    pedido: Mapped[Pedido] = relationship(back_populates="cuotas")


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


class FotoCliente(Base):
    """Foto subida por un cliente desde /mi-cuenta mostrando su pieza en
    contexto (galería UGC, /galeria). Requiere aprobación de Jefa
    (`visible=False` por defecto) antes de aparecer en la web pública."""

    __tablename__ = "fotos_clientes"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    cliente_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("clientes.id"), nullable=False, index=True
    )
    pedido_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("pedidos.id"), nullable=True
    )
    foto_url: Mapped[str] = mapped_column(String(500), nullable=False)
    descripcion: Mapped[str] = mapped_column(String(280), default="")
    visible: Mapped[bool] = mapped_column(default=False, nullable=False)
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)

    cliente: Mapped[Cliente] = relationship()


class ReferidoDescuento(Base):
    """Un registro por cada vez que se aplica el 5% de descuento por
    referido (ver DESCUENTO_REFERIDO_PCT): qué cliente lo ganó (referido_id),
    gracias al código de quién (referidor_id) y en qué pedido. Solo puede
    haber una fila por referido_id (el descuento se aplica una sola vez, en
    la primera compra que use un código válido)."""

    __tablename__ = "referidos_descuentos"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    referidor_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("clientes.id"), nullable=False, index=True
    )
    referido_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("clientes.id"), nullable=False, index=True
    )
    pedido_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("pedidos.id"), nullable=False)
    descuento_pct: Mapped[float] = mapped_column(Numeric(5, 4), nullable=False)
    aplicado_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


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
