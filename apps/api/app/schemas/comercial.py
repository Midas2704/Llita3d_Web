from datetime import datetime

from pydantic import BaseModel, EmailStr, Field

from app.models.comercial import EstadoPedido, MetodoPago, TipoSubmission


class RegistroClienteRequest(BaseModel):
    nombre: str = Field(min_length=2, max_length=120)
    email: EmailStr
    telefono: str = Field(min_length=6, max_length=30)
    password: str = Field(min_length=6, max_length=100)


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


class ClienteResponse(BaseModel):
    id: str
    nombre: str
    email: str
    telefono: str
    direccion: str
    creadoEn: datetime

    @classmethod
    def from_model(cls, cliente) -> "ClienteResponse":
        return cls(
            id=str(cliente.id),
            nombre=cliente.nombre,
            email=cliente.email,
            telefono=cliente.telefono,
            direccion=cliente.direccion,
            creadoEn=cliente.created_at,
        )


class ClienteConTokenResponse(BaseModel):
    cliente: ClienteResponse
    access_token: str


class EventoHistorialResponse(BaseModel):
    estado: EstadoPedido
    fecha: datetime
    nota: str | None = None

    @classmethod
    def from_model(cls, evento) -> "EventoHistorialResponse":
        return cls(estado=evento.estado, fecha=evento.fecha, nota=evento.nota)


class PagoResponse(BaseModel):
    metodo: MetodoPago
    monto: float
    referencia: str
    instrucciones: str
    creadoEn: datetime
    confirmadoEn: datetime | None = None
    notaConfirmacion: str | None = None

    @classmethod
    def from_model(cls, pago) -> "PagoResponse":
        return cls(
            metodo=pago.metodo,
            monto=float(pago.monto),
            referencia=pago.referencia,
            instrucciones=pago.instrucciones,
            creadoEn=pago.creado_en,
            confirmadoEn=pago.confirmado_en,
            notaConfirmacion=pago.nota_confirmacion,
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
    clienteEmail: str
    productoSlug: str
    productoNombre: str
    cantidad: int
    estado: EstadoPedido
    total: float | None
    regionEnvio: str | None = None
    costoEnvio: float | None = None
    creadoEn: datetime
    historial: list[EventoHistorialResponse]
    pago: PagoResponse | None = None
    calificacion: CalificacionResponse | None = None
    items: list[ItemPedidoResponse] = []

    @classmethod
    def from_model(cls, pedido) -> "PedidoResponse":
        return cls(
            id=str(pedido.id),
            referencia=pedido.referencia,
            clienteEmail=pedido.cliente.email,
            productoSlug=pedido.producto_slug,
            productoNombre=pedido.producto_nombre,
            cantidad=pedido.cantidad,
            estado=pedido.estado,
            total=float(pedido.total) if pedido.total is not None else None,
            regionEnvio=pedido.region_envio,
            costoEnvio=float(pedido.costo_envio) if pedido.costo_envio is not None else None,
            creadoEn=pedido.created_at,
            historial=[EventoHistorialResponse.from_model(e) for e in pedido.historial],
            pago=PagoResponse.from_model(pedido.pago) if pedido.pago else None,
            calificacion=(
                CalificacionResponse.from_model(pedido.calificacion) if pedido.calificacion else None
            ),
            items=[ItemPedidoResponse.from_model(i) for i in pedido.items],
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


class IniciarPagoRequest(BaseModel):
    metodo: MetodoPago


class ActualizarEnvioPedidoRequest(BaseModel):
    # None/vacío = "Retiro en taller / Sin envío" (costo 0).
    regionEnvio: str | None = Field(default=None, max_length=80)


class ConfirmarPagoRequest(BaseModel):
    nota: str | None = Field(default=None, max_length=500)


class CalificarPedidoRequest(BaseModel):
    estrellas: int = Field(ge=1, le=5)
    comentario: str | None = Field(default=None, max_length=500)


class CompraDirectaRequest(BaseModel):
    productoSlug: str = Field(min_length=1, max_length=120)
    productoNombre: str = Field(min_length=1, max_length=200)
    cantidad: int = Field(ge=1)
    precioUnitario: float = Field(gt=0)


class ItemCarritoRequest(BaseModel):
    productoSlug: str = Field(min_length=1, max_length=120)
    productoNombre: str = Field(min_length=1, max_length=200)
    cantidad: int = Field(ge=1)
    precioUnitario: float = Field(gt=0)


class CompraCarritoRequest(BaseModel):
    items: list[ItemCarritoRequest] = Field(min_length=1)


class OpcionPagoResponse(BaseModel):
    metodo: MetodoPago
    habilitado: bool
    monto: float


class OpcionesPagoResponse(BaseModel):
    totalBase: float
    descuentoTransferenciaPct: float
    opciones: list[OpcionPagoResponse]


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


class CrearSubmissionRequest(BaseModel):
    datos: dict


class SubmissionResponse(BaseModel):
    referencia: str
    tipo: TipoSubmission
    recibidoEn: datetime
