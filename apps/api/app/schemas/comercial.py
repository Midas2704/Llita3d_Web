from datetime import datetime

from pydantic import BaseModel, EmailStr, Field, field_validator

from app.models.comercial import (
    EstadoPedido,
    ItemFavoritoTipo,
    MetodoPago,
    OrigenPedido,
    TipoPago,
    TipoSubmission,
)


class RegistroClienteRequest(BaseModel):
    nombre: str = Field(min_length=2, max_length=120)
    email: EmailStr
    telefono: str = Field(min_length=6, max_length=30)
    password: str = Field(min_length=6, max_length=100)
    # Código de otro cliente (ver programa de referidos). Si es válido, queda
    # guardado como referido_por_id; el 5% de descuento se aplica recién en
    # la primera compra (ver CompraDirectaRequest/CompraCarritoRequest).
    codigoReferido: str | None = Field(default=None, max_length=20)


class LoginClienteRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)


class RecuperarPasswordRequest(BaseModel):
    email: EmailStr


class RecuperarPasswordResponse(BaseModel):
    mensaje: str
    # Solo presente cuando no hay proveedor de email configurado (desarrollo
    #/pruebas): en producción, con SMTP configurado, siempre es None y el
    # link llega por correo.
    token: str | None = None


class NuevaPasswordRequest(BaseModel):
    token: str = Field(min_length=1)
    password: str = Field(min_length=6, max_length=100)


class ActualizarPerfilClienteRequest(BaseModel):
    nombre: str = Field(min_length=2, max_length=120)
    telefono: str = Field(min_length=6, max_length=30)
    direccion: str = Field(default="", max_length=200)


class PushSubscriptionKeys(BaseModel):
    p256dh: str = Field(min_length=1)
    auth: str = Field(min_length=1)


class PushSubscriptionRequest(BaseModel):
    """Forma estándar de un PushSubscription.toJSON() del navegador."""

    endpoint: str = Field(min_length=1, max_length=2000)
    keys: PushSubscriptionKeys


class PushSubscriptionDeleteRequest(BaseModel):
    endpoint: str = Field(min_length=1, max_length=2000)


class TierClienteResponse(BaseModel):
    id: str
    nombre: str
    descuentoPorcentaje: int
    descripcion: str
    colorBadge: str
    activo: bool
    orden: int

    @classmethod
    def from_model(cls, tier) -> "TierClienteResponse":
        return cls(
            id=str(tier.id),
            nombre=tier.nombre,
            descuentoPorcentaje=tier.descuento_porcentaje,
            descripcion=tier.descripcion,
            colorBadge=tier.color_badge,
            activo=tier.activo,
            orden=tier.orden,
        )


class CrearTierRequest(BaseModel):
    nombre: str = Field(min_length=1, max_length=40)
    descuentoPorcentaje: int = Field(ge=0, le=100, default=0)
    descripcion: str = Field(default="", max_length=500)
    colorBadge: str = Field(default="#2563EB", min_length=4, max_length=7)
    activo: bool = True
    orden: int = 0


class ActualizarTierRequest(BaseModel):
    nombre: str = Field(min_length=1, max_length=40)
    descuentoPorcentaje: int = Field(ge=0, le=100)
    descripcion: str = Field(default="", max_length=500)
    colorBadge: str = Field(min_length=4, max_length=7)
    activo: bool
    orden: int = 0


class AsignarTierClienteRequest(BaseModel):
    # None = Normal (quita el tier y el descuento personalizado).
    tierId: str | None = None
    descuentoPersonalizadoPct: int | None = Field(default=None, ge=0, le=100)
    nombreOrganizacion: str | None = Field(default=None, max_length=200)


class EventoHistorialTierResponse(BaseModel):
    fecha: datetime
    tierNombre: str | None = None
    descuentoPersonalizadoPct: int | None = None
    actor: str


class ClienteResponse(BaseModel):
    id: str
    nombre: str
    email: str
    telefono: str
    direccion: str
    emailVerificado: bool
    creadoEn: datetime
    tier: TierClienteResponse | None = None
    descuentoPersonalizadoPct: int | None = None
    descuentoEfectivoPct: int
    nombreOrganizacion: str
    tierHistorial: list[EventoHistorialTierResponse] = []
    codigoReferido: str | None = None

    @classmethod
    def from_model(cls, cliente) -> "ClienteResponse":
        return cls(
            id=str(cliente.id),
            nombre=cliente.nombre,
            email=cliente.email,
            telefono=cliente.telefono,
            direccion=cliente.direccion,
            emailVerificado=cliente.email_verificado,
            creadoEn=cliente.created_at,
            tier=TierClienteResponse.from_model(cliente.tier) if cliente.tier else None,
            descuentoPersonalizadoPct=cliente.descuento_personalizado_pct,
            descuentoEfectivoPct=cliente.descuento_efectivo_pct,
            nombreOrganizacion=cliente.nombre_organizacion,
            tierHistorial=[
                EventoHistorialTierResponse(
                    fecha=e["fecha"],
                    tierNombre=e.get("tierNombre"),
                    descuentoPersonalizadoPct=e.get("descuentoPersonalizadoPct"),
                    actor=e.get("actor", ""),
                )
                for e in (cliente.tier_historial or [])
            ],
            codigoReferido=cliente.codigo_referido,
        )


class ReferidoResponse(BaseModel):
    nombre: str
    email: str
    creadoEn: datetime
    descuentoAplicado: bool
    pedidoReferencia: str | None = None


class MisReferidosResponse(BaseModel):
    codigoReferido: str | None
    referidos: list[ReferidoResponse]
    descuentosAplicados: int


class ReenviarVerificacionResponse(BaseModel):
    mensaje: str
    token: str | None = None


class VerificarEmailResponse(BaseModel):
    mensaje: str


class ClienteConTokenResponse(BaseModel):
    cliente: ClienteResponse
    access_token: str
    # Solo viene si no hay RESEND_API_KEY configurada (modo desarrollo/prueba,
    # mismo patrón que recuperar contraseña): permite verificar el correo sin
    # depender de un email real.
    tokenVerificacion: str | None = None


class EventoHistorialResponse(BaseModel):
    estado: EstadoPedido
    fecha: datetime
    nota: str | None = None

    @classmethod
    def from_model(cls, evento) -> "EventoHistorialResponse":
        return cls(estado=evento.estado, fecha=evento.fecha, nota=evento.nota)


class PagoResponse(BaseModel):
    tipo: TipoPago
    metodo: MetodoPago
    monto: float
    referencia: str
    instrucciones: str
    creadoEn: datetime
    confirmadoEn: datetime | None = None
    notaConfirmacion: str | None = None
    comprobanteUrl: str | None = None

    @classmethod
    def from_model(cls, pago) -> "PagoResponse":
        return cls(
            tipo=pago.tipo,
            metodo=pago.metodo,
            monto=float(pago.monto),
            referencia=pago.referencia,
            instrucciones=pago.instrucciones,
            creadoEn=pago.creado_en,
            confirmadoEn=pago.confirmado_en,
            notaConfirmacion=pago.nota_confirmacion,
            comprobanteUrl=pago.comprobante_url,
        )


class CalificacionResponse(BaseModel):
    estrellas: int
    comentario: str | None = None
    creadoEn: datetime

    @classmethod
    def from_model(cls, calificacion) -> "CalificacionResponse":
        return cls(
            estrellas=calificacion.estrellas,
            comentario=calificacion.comentario,
            creadoEn=calificacion.creado_en,
        )


class CuotaResponse(BaseModel):
    numero: int
    monto: float
    vencimiento: datetime
    # Calculado (no es una columna, ver CuotaPedido): True si lo ya pagado
    # del pedido cubre el acumulado de cuotas hasta esta.
    pagada: bool

    @classmethod
    def from_model(cls, cuota, pagada: bool) -> "CuotaResponse":
        return cls(
            numero=cuota.numero, monto=float(cuota.monto), vencimiento=cuota.vencimiento, pagada=pagada
        )


class ItemPedidoResponse(BaseModel):
    productoSlug: str
    productoNombre: str
    cantidad: int
    precioUnitario: float
    subtotal: float

    @classmethod
    def from_model(cls, item) -> "ItemPedidoResponse":
        return cls(
            productoSlug=item.producto_slug,
            productoNombre=item.producto_nombre,
            cantidad=item.cantidad,
            precioUnitario=float(item.precio_unitario),
            subtotal=float(item.subtotal),
        )


class PedidoResponse(BaseModel):
    id: str
    referencia: str
    tokenTracking: str
    clienteEmail: str
    productoSlug: str
    productoNombre: str
    cantidad: int
    estado: EstadoPedido
    origen: OrigenPedido
    total: float | None
    regionEnvio: str | None = None
    costoEnvio: float | None = None
    fechaEntregaDeseada: str | None = None
    recargoDinamicoPct: float | None = None
    recargoDinamicoDetalle: str | None = None
    prioridad: int = 0
    etiquetas: list[str] = []
    creadoEn: datetime
    historial: list[EventoHistorialResponse]
    pagos: list[PagoResponse]
    # Último pago (pendiente si hay uno, si no el más reciente): se mantiene
    # además de `pagos` porque la mayoría de las vistas solo necesitan el
    # pago "actual".
    pago: PagoResponse | None = None
    # Total pagado (suma de pagos confirmados, online + manuales) y saldo
    # pendiente (None si el pedido no tiene total definido todavía). Un
    # pedido personalizado puede tener varios pagos parciales (ver
    # TipoPago.MANUAL), no solo adelanto/saldo.
    totalPagado: float
    saldoPendiente: float | None = None
    calificacion: CalificacionResponse | None = None
    items: list[ItemPedidoResponse] = []
    # Plan de pago en cuotas (ver CuotaPedido), vacío si el cliente no eligió
    # pagar en cuotas.
    cuotas: list[CuotaResponse] = []

    @classmethod
    def from_model(cls, pedido) -> "PedidoResponse":
        pagos = list(pedido.pagos)
        ultimo_pago = next((p for p in reversed(pagos) if p.confirmado_en is None), None) or (
            pagos[-1] if pagos else None
        )
        total_pagado = round(
            sum(float(p.monto_saldado) for p in pagos if p.confirmado_en is not None), 2
        )
        total_con_envio = (
            float(pedido.total) + float(pedido.costo_envio or 0) if pedido.total is not None else None
        )
        cuotas_respuesta: list[CuotaResponse] = []
        acumulado_cuotas = 0.0
        for cuota in sorted(pedido.cuotas, key=lambda c: c.numero):
            acumulado_cuotas = round(acumulado_cuotas + float(cuota.monto), 2)
            cuotas_respuesta.append(
                CuotaResponse.from_model(cuota, pagada=acumulado_cuotas <= total_pagado + 0.01)
            )
        return cls(
            id=str(pedido.id),
            referencia=pedido.referencia,
            tokenTracking=str(pedido.token_tracking),
            clienteEmail=pedido.cliente.email,
            productoSlug=pedido.producto_slug,
            productoNombre=pedido.producto_nombre,
            cantidad=pedido.cantidad,
            estado=pedido.estado,
            origen=pedido.origen,
            total=float(pedido.total) if pedido.total is not None else None,
            regionEnvio=pedido.region_envio,
            costoEnvio=float(pedido.costo_envio) if pedido.costo_envio is not None else None,
            fechaEntregaDeseada=(
                pedido.fecha_entrega_deseada.isoformat() if pedido.fecha_entrega_deseada else None
            ),
            recargoDinamicoPct=(
                float(pedido.recargo_dinamico_pct) if pedido.recargo_dinamico_pct is not None else None
            ),
            recargoDinamicoDetalle=pedido.recargo_dinamico_detalle,
            prioridad=pedido.prioridad,
            etiquetas=list(pedido.etiquetas or []),
            creadoEn=pedido.created_at,
            historial=[EventoHistorialResponse.from_model(e) for e in pedido.historial],
            pagos=[PagoResponse.from_model(p) for p in pagos],
            pago=PagoResponse.from_model(ultimo_pago) if ultimo_pago else None,
            totalPagado=total_pagado,
            saldoPendiente=(
                round(total_con_envio - total_pagado, 2) if total_con_envio is not None else None
            ),
            calificacion=(
                CalificacionResponse.from_model(pedido.calificacion) if pedido.calificacion else None
            ),
            items=[ItemPedidoResponse.from_model(i) for i in pedido.items],
            cuotas=cuotas_respuesta,
        )


class EnvioTrackingResponse(BaseModel):
    transportista: str | None
    tracking: str | None
    estado: str


class PedidoTrackingResponse(BaseModel):
    """Vista pública (sin login) de un pedido, por su `token_tracking`: solo
    lo que el cliente necesita para seguir su pedido, sin datos propios ni
    de otros (email, totales, pagos)."""

    referencia: str
    productoNombre: str
    cantidad: int
    estado: EstadoPedido
    creadoEn: datetime
    historial: list[EventoHistorialResponse]
    envio: EnvioTrackingResponse | None = None

    @classmethod
    def from_model(cls, pedido, envio=None) -> "PedidoTrackingResponse":
        return cls(
            referencia=pedido.referencia,
            productoNombre=pedido.producto_nombre,
            cantidad=pedido.cantidad,
            estado=pedido.estado,
            creadoEn=pedido.created_at,
            historial=[EventoHistorialResponse.from_model(e) for e in pedido.historial],
            envio=(
                EnvioTrackingResponse(
                    transportista=envio.transportista, tracking=envio.tracking, estado=envio.estado
                )
                if envio is not None
                else None
            ),
        )


class CrearPedidoRequest(BaseModel):
    clienteEmail: EmailStr
    productoSlug: str = Field(min_length=1, max_length=120)
    productoNombre: str = Field(min_length=1, max_length=200)
    cantidad: int = Field(ge=1)


class ActualizarEstadoPedidoRequest(BaseModel):
    estado: EstadoPedido
    nota: str | None = Field(default=None, max_length=500)
    total: float | None = Field(default=None, ge=0)


class ActualizarPrioridadPedidoRequest(BaseModel):
    # 0=normal, 1=urgente, 2=crítico.
    prioridad: int = Field(ge=0, le=2)


class ActualizarEtiquetasPedidoRequest(BaseModel):
    etiquetas: list[str] = Field(default_factory=list, max_length=20)

    @field_validator("etiquetas")
    @classmethod
    def _limpiar_etiquetas(cls, valor: list[str]) -> list[str]:
        limpias: list[str] = []
        vistas: set[str] = set()
        for etiqueta in valor:
            texto = etiqueta.strip()
            if not texto or len(texto) > 40:
                continue
            clave = texto.lower()
            if clave in vistas:
                continue
            vistas.add(clave)
            limpias.append(texto)
        return limpias


class IniciarPagoRequest(BaseModel):
    metodo: MetodoPago


class ActualizarEnvioPedidoRequest(BaseModel):
    # None/vacío = "Retiro en taller / Sin envío" (costo 0).
    regionEnvio: str | None = Field(default=None, max_length=80)


class CalificarPedidoRequest(BaseModel):
    estrellas: int = Field(ge=1, le=5)
    comentario: str | None = Field(default=None, max_length=500)


class CompraDirectaRequest(BaseModel):
    productoSlug: str = Field(min_length=1, max_length=120)
    productoNombre: str = Field(min_length=1, max_length=200)
    cantidad: int = Field(ge=1)
    precioUnitario: float = Field(gt=0)
    # Tarifas dinámicas (ver app.api.v1.tarifas_dinamicas): la tienda es
    # compra inmediata, así que no hay fecha de entrega que elegir; solo se
    # evalúa el recargo por fecha festiva, usando la fecha de hoy.
    # Puntos del programa de fidelización que el cliente quiere canjear como
    # descuento en esta compra (ver app.api.v1.puntos.canjear_puntos).
    puntosACanjear: int = Field(default=0, ge=0)
    # Código de referido (opcional, ver programa de referidos). Si no se
    # envía pero el cliente ya tiene un referidor asignado desde el registro
    # y todavía no ha usado su descuento, se aplica igual.
    codigoReferido: str | None = Field(default=None, max_length=20)


class ItemCarritoRequest(BaseModel):
    productoSlug: str = Field(min_length=1, max_length=120)
    productoNombre: str = Field(min_length=1, max_length=200)
    cantidad: int = Field(ge=1)
    precioUnitario: float = Field(gt=0)


class CompraCarritoRequest(BaseModel):
    items: list[ItemCarritoRequest] = Field(min_length=1)
    puntosACanjear: int = Field(default=0, ge=0)
    codigoReferido: str | None = Field(default=None, max_length=20)


class OpcionPagoResponse(BaseModel):
    metodo: MetodoPago
    habilitado: bool
    monto: float


class OpcionesPagoResponse(BaseModel):
    # Etapa que se está pagando ahora: ADELANTO/SALDO (pedido personalizado,
    # ver OrigenPedido), CUOTA (plan de cuotas, ver CuotaPedido) o COMPLETO
    # (tienda, o pedido sin plan de cuotas). totalBase es el monto de ESTA
    # etapa (ya viene con el envío incluido cuando corresponde); totalPedido
    # es el total completo del pedido, para mostrar "adelanto de $X sobre $Y".
    etapa: TipoPago
    totalBase: float
    totalPedido: float
    descuentoTransferenciaPct: float
    opciones: list[OpcionPagoResponse]
    # Solo si etapa == CUOTA: qué cuota del plan es esta y cuántas hay en total.
    cuotaNumero: int | None = None
    cuotasTotal: int | None = None


class ElegibilidadCuotasResponse(BaseModel):
    """Si este pedido puede ofrecer pago en cuotas en el checkout (total con
    envío ya conocido y por encima del mínimo configurado) y qué opciones
    de número de cuotas mostrar."""

    elegible: bool
    cuotasMinimas: int = 2
    cuotasMaximas: int


class CrearPlanCuotasRequest(BaseModel):
    numeroCuotas: int = Field(ge=2, le=12)


class MercadoPagoPreferenceResponse(BaseModel):
    initPoint: str


class ResumenCalificacionesResponse(BaseModel):
    total: int
    promedio: float
    satisfechos: int


class CalificacionRecienteResponse(BaseModel):
    estrellas: int
    comentario: str
    nombreCliente: str
    productoNombre: str


class FavoritoRequest(BaseModel):
    itemTipo: ItemFavoritoTipo
    itemId: str = Field(min_length=1, max_length=160)


class FavoritoResponse(BaseModel):
    itemTipo: ItemFavoritoTipo
    itemId: str
    # Detalle del item, resuelto por el backend según itemTipo (puede venir
    # vacío si el item fue eliminado de su origen pero el favorito quedó).
    nombre: str
    imagenUrl: str | None
    precio: float | None
    slugOrId: str
    disponible: bool
    creadoEn: datetime


class CrearSubmissionRequest(BaseModel):
    datos: dict


class SubmissionResponse(BaseModel):
    referencia: str
    tipo: TipoSubmission
    recibidoEn: datetime


class MockupPublicoResponse(BaseModel):
    referencia: str
    mockupUrl: str
    mockupEstado: str
    mockupComentario: str | None = None
    productoNombre: str | None = None


class RechazarMockupRequest(BaseModel):
    comentario: str = Field(min_length=3, max_length=500)
