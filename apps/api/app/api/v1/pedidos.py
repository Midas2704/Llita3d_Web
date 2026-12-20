import random
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.api.deps import Principal, get_current_cliente, get_current_principal, require_roles
from app.api.v1.configuracion import obtener_configuracion_pagos
from app.core.audit import registrar_auditoria
from app.core.config import settings
from app.core.rate_limit import client_ip
from app.db.base import get_db
from app.models.comercial import (
    METODOS_PAGO_HABILITADOS,
    CalificacionPedido,
    Cliente,
    EstadoPedido,
    EventoHistorialPedido,
    ItemPedido,
    MetodoPago,
    PagoPedido,
    Pedido,
)
from app.models.logistica import TarifaEnvio
from app.models.rbac import RoleName, User
from app.schemas.comercial import (
    ActualizarEnvioPedidoRequest,
    ActualizarEstadoPedidoRequest,
    CalificarPedidoRequest,
    CompraCarritoRequest,
    CompraDirectaRequest,
    ConfirmarPagoRequest,
    CrearPedidoRequest,
    IniciarPagoRequest,
    MercadoPagoPreferenceResponse,
    OpcionesPagoResponse,
    OpcionPagoResponse,
    PedidoResponse,
)
from app.services.email import (
    enviar_cotizacion_lista,
    enviar_pago_confirmado,
    enviar_pedido_listo,
    notificar_equipo_pago_confirmado,
)
from app.services.mercadopago import MercadoPagoError, crear_preferencia

router = APIRouter(prefix="/pedidos", tags=["pedidos"])

ROLES_GESTION_PEDIDOS = (
    RoleName.SUPERADMIN,
    RoleName.COMERCIAL,
    RoleName.ATENCION_CLIENTE,
    RoleName.FINANZAS,
)


def _query_base(db: Session):
    return select(Pedido).options(
        joinedload(Pedido.cliente),
        joinedload(Pedido.historial),
        joinedload(Pedido.pago),
        joinedload(Pedido.items),
    )


@router.get(
    "",
    response_model=list[PedidoResponse],
    dependencies=[Depends(require_roles(*ROLES_GESTION_PEDIDOS))],
)
def listar(
    cliente_email: str | None = Query(default=None), db: Session = Depends(get_db)
) -> list[PedidoResponse]:
    stmt = _query_base(db)
    if cliente_email:
        stmt = stmt.join(Cliente).where(Cliente.email.ilike(cliente_email))
    pedidos = db.scalars(stmt.order_by(Pedido.created_at.desc())).unique().all()
    return [PedidoResponse.from_model(p) for p in pedidos]


@router.post(
    "",
    response_model=PedidoResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(*ROLES_GESTION_PEDIDOS))],
)
def crear(payload: CrearPedidoRequest, db: Session = Depends(get_db)) -> PedidoResponse:
    """Staff (COMERCIAL/SUPERADMIN/ATENCION_CLIENTE/FINANZAS): registra un
    pedido para un cliente ya existente, típicamente tras evaluar una
    solicitud de cotización (ver /submissions). No hay conversión automática
    SOL -> pedido todavía: es una regla de negocio pendiente (ver README)."""
    cliente = db.scalar(select(Cliente).where(Cliente.email == payload.clienteEmail))
    if cliente is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No existe un cliente con ese correo.")

    referencia = _generar_referencia_pedido()
    pedido = Pedido(
        referencia=referencia,
        cliente_id=cliente.id,
        producto_slug=payload.productoSlug,
        producto_nombre=payload.productoNombre,
        cantidad=payload.cantidad,
        estado=EstadoPedido.SOLICITADO,
    )
    db.add(pedido)
    db.flush()
    db.add(EventoHistorialPedido(pedido_id=pedido.id, estado=EstadoPedido.SOLICITADO))
    db.commit()
    return PedidoResponse.from_model(_obtener_o_404(db, str(pedido.id)))


def _requerir_email_verificado(cliente: Cliente) -> None:
    if not cliente.email_verificado:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Verifica tu correo antes de comprar o pagar. Revisa tu bandeja de entrada.",
        )


@router.post("/compra-directa", response_model=PedidoResponse, status_code=status.HTTP_201_CREATED)
def comprar_directo(
    payload: CompraDirectaRequest,
    cliente: Cliente = Depends(get_current_cliente),
    db: Session = Depends(get_db),
) -> PedidoResponse:
    """Cliente autenticado: compra inmediata desde /tienda. A diferencia de
    /pedidos (cotización manual del staff), el precio ya es conocido de
    antemano, así que el pedido nace directo en estado COTIZADO, listo para
    pagar (ver POST /pedidos/{id}/pago)."""
    _requerir_email_verificado(cliente)
    referencia = _generar_referencia_pedido()
    total = round(payload.precioUnitario * payload.cantidad, 2)
    pedido = Pedido(
        referencia=referencia,
        cliente_id=cliente.id,
        producto_slug=payload.productoSlug,
        producto_nombre=payload.productoNombre,
        cantidad=payload.cantidad,
        estado=EstadoPedido.COTIZADO,
        total=total,
    )
    db.add(pedido)
    db.flush()
    db.add(
        EventoHistorialPedido(
            pedido_id=pedido.id, estado=EstadoPedido.SOLICITADO, nota="Compra inmediata desde /tienda."
        )
    )
    db.add(
        EventoHistorialPedido(
            pedido_id=pedido.id,
            estado=EstadoPedido.COTIZADO,
            nota=f"Precio fijo de tienda: ${total:,.0f}".replace(",", "."),
        )
    )
    db.commit()
    return PedidoResponse.from_model(_obtener_o_404(db, str(pedido.id)))


@router.post("/compra-carrito", response_model=PedidoResponse, status_code=status.HTTP_201_CREATED)
def comprar_carrito(
    payload: CompraCarritoRequest,
    cliente: Cliente = Depends(get_current_cliente),
    db: Session = Depends(get_db),
) -> PedidoResponse:
    """Cliente autenticado: checkout del carrito de /tienda con uno o más
    productos distintos. Crea UN pedido (igual que /compra-directa) con un
    ItemPedido por cada producto del carrito; producto_nombre/cantidad/total
    del pedido quedan como resumen agregado para no romper las vistas que
    asumen un solo producto por pedido."""
    _requerir_email_verificado(cliente)
    items = payload.items
    total = round(sum(item.precioUnitario * item.cantidad for item in items), 2)
    cantidad_total = sum(item.cantidad for item in items)
    if len(items) == 1:
        producto_slug = items[0].productoSlug
        producto_nombre = items[0].productoNombre
    else:
        producto_slug = "carrito"
        producto_nombre = f"{items[0].productoNombre} y {len(items) - 1} producto(s) más"

    referencia = _generar_referencia_pedido()
    pedido = Pedido(
        referencia=referencia,
        cliente_id=cliente.id,
        producto_slug=producto_slug,
        producto_nombre=producto_nombre,
        cantidad=cantidad_total,
        estado=EstadoPedido.COTIZADO,
        total=total,
    )
    db.add(pedido)
    db.flush()
    for item in items:
        db.add(
            ItemPedido(
                pedido_id=pedido.id,
                producto_slug=item.productoSlug,
                producto_nombre=item.productoNombre,
                cantidad=item.cantidad,
                precio_unitario=item.precioUnitario,
                subtotal=round(item.precioUnitario * item.cantidad, 2),
            )
        )
    db.add(
        EventoHistorialPedido(
            pedido_id=pedido.id,
            estado=EstadoPedido.SOLICITADO,
            nota="Compra inmediata desde el carrito de /tienda.",
        )
    )
    db.add(
        EventoHistorialPedido(
            pedido_id=pedido.id,
            estado=EstadoPedido.COTIZADO,
            nota=f"Precio fijo de tienda: ${total:,.0f}".replace(",", "."),
        )
    )
    db.commit()
    return PedidoResponse.from_model(_obtener_o_404(db, str(pedido.id)))


def _generar_referencia_pedido() -> str:
    yyyymmdd = datetime.now(timezone.utc).strftime("%Y%m%d")
    aleatorio = "".join(random.choices("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", k=5))
    return f"SOL-{yyyymmdd}-{aleatorio}"


@router.get("/mias", response_model=list[PedidoResponse])
def mias(
    cliente: Cliente = Depends(get_current_cliente), db: Session = Depends(get_db)
) -> list[PedidoResponse]:
    stmt = _query_base(db).where(Pedido.cliente_id == cliente.id).order_by(Pedido.created_at.desc())
    pedidos = db.scalars(stmt).unique().all()
    return [PedidoResponse.from_model(p) for p in pedidos]


def _obtener_o_404(db: Session, pedido_id: str) -> Pedido:
    try:
        pid = uuid.UUID(pedido_id)
    except ValueError:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pedido no encontrado.")
    pedido = db.scalar(_query_base(db).where(Pedido.id == pid))
    if pedido is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pedido no encontrado.")
    return pedido


@router.get("/{pedido_id}", response_model=PedidoResponse)
def obtener(
    pedido_id: str, principal: Principal = Depends(get_current_principal), db: Session = Depends(get_db)
) -> PedidoResponse:
    # Cualquier rol de staff puede ver el detalle (lo necesitan Taller e
    # Inventario/Logística para enlazar sus propios registros al pedido);
    # solo un cliente dueño del pedido puede verlo si no es staff.
    pedido = _obtener_o_404(db, pedido_id)
    if principal.cliente is not None and pedido.cliente_id != principal.cliente.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pedido no encontrado.")
    return PedidoResponse.from_model(pedido)


@router.patch(
    "/{pedido_id}/estado",
    response_model=PedidoResponse,
)
def actualizar_estado(
    pedido_id: str,
    payload: ActualizarEstadoPedidoRequest,
    request: Request,
    actor: User = Depends(require_roles(*ROLES_GESTION_PEDIDOS)),
    db: Session = Depends(get_db),
) -> PedidoResponse:
    pedido = _obtener_o_404(db, pedido_id)
    pedido.estado = payload.estado
    if payload.total is not None:
        pedido.total = payload.total
    evento = EventoHistorialPedido(pedido_id=pedido.id, estado=payload.estado, nota=payload.nota)
    db.add(evento)
    db.add(pedido)
    registrar_auditoria(
        db,
        actor=actor,
        accion="PEDIDO_ESTADO_CAMBIADO",
        entidad="Pedido",
        entidad_id=str(pedido.id),
        detalle=f"{pedido.referencia}: estado -> {payload.estado.value}",
        ip=client_ip(request),
    )
    db.commit()

    if payload.estado == EstadoPedido.COTIZADO and pedido.total is not None:
        enviar_cotizacion_lista(
            pedido.cliente.email, pedido.cliente.nombre, pedido.referencia, float(pedido.total)
        )
    elif payload.estado == EstadoPedido.LISTO:
        enviar_pedido_listo(pedido.cliente.email, pedido.cliente.nombre, pedido.referencia)

    return PedidoResponse.from_model(_obtener_o_404(db, pedido_id))


def _total_con_envio(pedido: Pedido) -> float:
    return float(pedido.total) + float(pedido.costo_envio or 0)


@router.patch("/{pedido_id}/envio", response_model=PedidoResponse)
def actualizar_envio(
    pedido_id: str,
    payload: ActualizarEnvioPedidoRequest,
    cliente: Cliente = Depends(get_current_cliente),
    db: Session = Depends(get_db),
) -> PedidoResponse:
    """Cliente elige región de envío (o retiro en taller, costo 0) antes de
    pagar. Solo se puede cambiar mientras no haya un pago en curso."""
    pedido = _obtener_o_404(db, pedido_id)
    if pedido.cliente_id != cliente.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pedido no encontrado.")
    if pedido.estado != EstadoPedido.COTIZADO:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Este pedido no tiene una cotización aprobada lista para pago."
        )

    if not payload.regionEnvio:
        pedido.region_envio = None
        pedido.costo_envio = 0
    else:
        tarifa = db.scalar(
            select(TarifaEnvio).where(TarifaEnvio.region == payload.regionEnvio, TarifaEnvio.activa.is_(True))
        )
        if tarifa is None:
            raise HTTPException(
                status.HTTP_404_NOT_FOUND, "No hay una tarifa de envío activa para esa región."
            )
        pedido.region_envio = tarifa.region
        pedido.costo_envio = tarifa.precio

    db.add(pedido)
    db.commit()
    return PedidoResponse.from_model(_obtener_o_404(db, pedido_id))


def _habilitado(metodo: MetodoPago) -> bool:
    if metodo == MetodoPago.MERCADOPAGO:
        return settings.mercadopago_habilitado
    if metodo == MetodoPago.FLOW:
        return settings.flow_habilitado
    return metodo in METODOS_PAGO_HABILITADOS


@router.get("/{pedido_id}/pago/opciones", response_model=OpcionesPagoResponse)
def opciones_pago(
    pedido_id: str,
    cliente: Cliente = Depends(get_current_cliente),
    db: Session = Depends(get_db),
) -> OpcionesPagoResponse:
    """Precio final por cada medio de pago: transferencia tiene descuento
    porque evita la comisión de pasarela (ver DESCUENTO_TRANSFERENCIA)."""
    pedido = _obtener_o_404(db, pedido_id)
    if pedido.cliente_id != cliente.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pedido no encontrado.")
    if pedido.total is None:
        raise HTTPException(status.HTTP_409_CONFLICT, "El pedido no tiene un total definido.")

    total = _total_con_envio(pedido)
    descuento_transferencia = float(obtener_configuracion_pagos(db).descuento_transferencia_pct)
    monto_transferencia = round(total * (1 - descuento_transferencia), 2)
    return OpcionesPagoResponse(
        totalBase=total,
        descuentoTransferenciaPct=descuento_transferencia,
        opciones=[
            OpcionPagoResponse(
                metodo=MetodoPago.TRANSFERENCIA, habilitado=True, monto=monto_transferencia
            ),
            OpcionPagoResponse(
                metodo=MetodoPago.MERCADOPAGO, habilitado=_habilitado(MetodoPago.MERCADOPAGO), monto=total
            ),
            OpcionPagoResponse(metodo=MetodoPago.FLOW, habilitado=_habilitado(MetodoPago.FLOW), monto=total),
        ],
    )


def _validar_pedido_para_pago(db: Session, pedido_id: str, cliente: Cliente) -> Pedido:
    _requerir_email_verificado(cliente)
    pedido = _obtener_o_404(db, pedido_id)
    if pedido.cliente_id != cliente.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pedido no encontrado.")
    if pedido.estado != EstadoPedido.COTIZADO:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Este pedido no tiene una cotización aprobada lista para pago."
        )
    if pedido.total is None:
        raise HTTPException(status.HTTP_409_CONFLICT, "El pedido no tiene un total definido.")
    return pedido


@router.post("/{pedido_id}/pago", response_model=PedidoResponse)
def iniciar_pago(
    pedido_id: str,
    payload: IniciarPagoRequest,
    cliente: Cliente = Depends(get_current_cliente),
    db: Session = Depends(get_db),
) -> PedidoResponse:
    """Transferencia bancaria (manual, se confirma luego desde /admin). Para
    Mercado Pago usa POST /{id}/pago/mercadopago, que crea la preferencia y
    redirige al cliente en vez de generar instrucciones de transferencia."""
    pedido = _validar_pedido_para_pago(db, pedido_id, cliente)
    if payload.metodo != MetodoPago.TRANSFERENCIA or not _habilitado(payload.metodo):
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY, "Este método de pago todavía no está disponible."
        )

    referencia = f"PAG-{pedido.referencia}"
    descuento_transferencia = float(obtener_configuracion_pagos(db).descuento_transferencia_pct)
    monto = round(_total_con_envio(pedido) * (1 - descuento_transferencia), 2)
    instrucciones = _instrucciones_transferencia(monto, referencia)

    pago = PagoPedido(
        pedido_id=pedido.id,
        metodo=payload.metodo,
        monto=monto,
        referencia=referencia,
        instrucciones=instrucciones,
    )
    pedido.estado = EstadoPedido.PENDIENTE_PAGO
    evento = EventoHistorialPedido(
        pedido_id=pedido.id,
        estado=EstadoPedido.PENDIENTE_PAGO,
        nota=f"Cliente seleccionó {payload.metodo.value.lower()} como método de pago.",
    )
    db.add(pago)
    db.add(evento)
    db.add(pedido)
    db.commit()
    return PedidoResponse.from_model(_obtener_o_404(db, pedido_id))


@router.post("/{pedido_id}/pago/mercadopago", response_model=MercadoPagoPreferenceResponse)
def iniciar_pago_mercadopago(
    pedido_id: str,
    cliente: Cliente = Depends(get_current_cliente),
    db: Session = Depends(get_db),
) -> MercadoPagoPreferenceResponse:
    if not settings.mercadopago_habilitado:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY, "Mercado Pago todavía no está disponible."
        )
    pedido = _validar_pedido_para_pago(db, pedido_id, cliente)

    referencia = f"PAG-{pedido.referencia}"
    monto = _total_con_envio(pedido)
    base_web = settings.public_web_url.rstrip("/")
    volver = f"{base_web}/mi-cuenta/pedidos/{pedido.id}/pago"
    try:
        preferencia = crear_preferencia(
            referencia=referencia,
            descripcion=f"{pedido.producto_nombre} ({pedido.referencia})",
            monto=monto,
            back_urls={
                "success": f"{volver}?mp_estado=exito",
                "failure": f"{volver}?mp_estado=error",
                "pending": f"{volver}?mp_estado=pendiente",
            },
            notification_url=(
                f"{settings.api_public_url.rstrip('/')}/api/v1/webhooks/mercadopago"
                if settings.api_public_url
                else None
            ),
        )
    except MercadoPagoError:
        raise HTTPException(
            status.HTTP_502_BAD_GATEWAY, "No pudimos conectar con Mercado Pago. Intenta nuevamente."
        )

    init_point = preferencia.get("init_point") or preferencia.get("sandbox_init_point")
    if not init_point:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, "Mercado Pago no devolvió un link de pago.")

    pago = PagoPedido(
        pedido_id=pedido.id,
        metodo=MetodoPago.MERCADOPAGO,
        monto=monto,
        referencia=referencia,
        instrucciones="Pago gestionado por Mercado Pago. Se confirmará automáticamente al aprobarse.",
    )
    pedido.estado = EstadoPedido.PENDIENTE_PAGO
    evento = EventoHistorialPedido(
        pedido_id=pedido.id,
        estado=EstadoPedido.PENDIENTE_PAGO,
        nota="Cliente seleccionó mercadopago como método de pago.",
    )
    db.add(pago)
    db.add(evento)
    db.add(pedido)
    db.commit()
    return MercadoPagoPreferenceResponse(initPoint=init_point)


@router.post(
    "/{pedido_id}/confirmar-pago",
    response_model=PedidoResponse,
)
def confirmar_pago(
    pedido_id: str,
    payload: ConfirmarPagoRequest,
    request: Request,
    actor: User = Depends(require_roles(*ROLES_GESTION_PEDIDOS)),
    db: Session = Depends(get_db),
) -> PedidoResponse:
    pedido = _obtener_o_404(db, pedido_id)
    if pedido.estado != EstadoPedido.PENDIENTE_PAGO or pedido.pago is None:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Este pedido no tiene un pago pendiente de confirmación."
        )

    pedido.pago.confirmado_en = datetime.now(timezone.utc)
    pedido.pago.nota_confirmacion = payload.nota
    pedido.estado = EstadoPedido.PAGADO
    evento = EventoHistorialPedido(
        pedido_id=pedido.id, estado=EstadoPedido.PAGADO, nota=payload.nota or "Pago confirmado."
    )
    db.add(evento)
    db.add(pedido)
    registrar_auditoria(
        db,
        actor=actor,
        accion="PEDIDO_PAGO_CONFIRMADO",
        entidad="Pedido",
        entidad_id=str(pedido.id),
        detalle=f"{pedido.referencia}: pago confirmado.",
        ip=client_ip(request),
    )
    db.commit()

    enviar_pago_confirmado(pedido.cliente.email, pedido.cliente.nombre, pedido.referencia)
    notificar_equipo_pago_confirmado(pedido.referencia, pedido.cliente.nombre, pedido.total)

    return PedidoResponse.from_model(_obtener_o_404(db, pedido_id))


@router.post("/{pedido_id}/recibir", response_model=PedidoResponse)
def marcar_recibido(
    pedido_id: str,
    cliente: Cliente = Depends(get_current_cliente),
    db: Session = Depends(get_db),
) -> PedidoResponse:
    """El cliente confirma que recibió su pedido (LISTO -> ENTREGADO), lo que
    habilita la calificación (ver POST .../calificar)."""
    pedido = _obtener_o_404(db, pedido_id)
    if pedido.cliente_id != cliente.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pedido no encontrado.")
    if pedido.estado != EstadoPedido.LISTO:
        raise HTTPException(status.HTTP_409_CONFLICT, "Este pedido todavía no está listo para entrega.")

    pedido.estado = EstadoPedido.ENTREGADO
    db.add(
        EventoHistorialPedido(
            pedido_id=pedido.id, estado=EstadoPedido.ENTREGADO, nota="Recibido por el cliente."
        )
    )
    db.add(pedido)
    db.commit()
    return PedidoResponse.from_model(_obtener_o_404(db, pedido_id))


@router.post("/{pedido_id}/calificar", response_model=PedidoResponse)
def calificar(
    pedido_id: str,
    payload: CalificarPedidoRequest,
    cliente: Cliente = Depends(get_current_cliente),
    db: Session = Depends(get_db),
) -> PedidoResponse:
    pedido = _obtener_o_404(db, pedido_id)
    if pedido.cliente_id != cliente.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pedido no encontrado.")
    if pedido.estado != EstadoPedido.ENTREGADO:
        raise HTTPException(status.HTTP_409_CONFLICT, "Solo puedes calificar un pedido ya entregado.")
    if pedido.calificacion is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "Este pedido ya fue calificado.")

    db.add(
        CalificacionPedido(pedido_id=pedido.id, estrellas=payload.estrellas, comentario=payload.comentario)
    )
    db.commit()
    return PedidoResponse.from_model(_obtener_o_404(db, pedido_id))


_DATOS_TRANSFERENCIA = {
    "banco": "Mercado Pago",
    "tipoCuenta": "Cuenta Vista",
    "numeroCuenta": "1071827240",
    "titular": "Angella Javiera Sánchez López",
    "rut": "20.776.101-K",
    "email": "angellasanchez220@gmail.com",
}


def _instrucciones_transferencia(total: float, referencia: str) -> str:
    return "\n".join(
        [
            f"Transfiere ${total:,.0f} a la siguiente cuenta:".replace(",", "."),
            f"Banco: {_DATOS_TRANSFERENCIA['banco']}",
            f"Tipo de cuenta: {_DATOS_TRANSFERENCIA['tipoCuenta']}",
            f"Número de cuenta: {_DATOS_TRANSFERENCIA['numeroCuenta']}",
            f"Titular: {_DATOS_TRANSFERENCIA['titular']}",
            f"RUT: {_DATOS_TRANSFERENCIA['rut']}",
            f"Envía el comprobante a {_DATOS_TRANSFERENCIA['email']} indicando la referencia {referencia}.",
        ]
    )
