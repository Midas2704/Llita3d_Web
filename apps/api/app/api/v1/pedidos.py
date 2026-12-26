import random
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.api.deps import Principal, get_current_cliente, get_current_principal, require_roles
from app.api.v1.configuracion import obtener_configuracion_pagos
from app.api.v1.puntos import acreditar_puntos_pedido, canjear_puntos
from app.api.v1.tarifas_dinamicas import calcular_recargo
from app.core.audit import registrar_auditoria
from app.core.config import settings
from app.core.push import enviar_push_cliente
from app.core.rate_limit import client_ip
from app.db.base import get_db
from app.models.comercial import (
    DESCUENTO_REFERIDO_PCT,
    DIAS_ENTRE_CUOTAS,
    METODOS_PAGO_HABILITADOS,
    CalificacionPedido,
    Cliente,
    CuotaPedido,
    EstadoPedido,
    EventoHistorialPedido,
    ItemPedido,
    MetodoPago,
    OrigenPedido,
    PagoPedido,
    Pedido,
    ReferidoDescuento,
    TipoPago,
)
from app.models.logistica import Envio, TarifaEnvio
from app.models.rbac import RoleName, User
from app.schemas.comercial import (
    ActualizarEnvioPedidoRequest,
    ActualizarEstadoPedidoRequest,
    ActualizarEtiquetasPedidoRequest,
    ActualizarPrioridadPedidoRequest,
    CalificarPedidoRequest,
    CompraCarritoRequest,
    CompraDirectaRequest,
    CrearPedidoRequest,
    CrearPlanCuotasRequest,
    ElegibilidadCuotasResponse,
    IniciarPagoRequest,
    MercadoPagoPreferenceResponse,
    OpcionesPagoResponse,
    OpcionPagoResponse,
    PedidoResponse,
    PedidoTrackingResponse,
)
from app.services.email import (
    enviar_cotizacion_lista,
    enviar_pago_confirmado,
    enviar_pedido_listo,
    notificar_equipo_pago_confirmado,
)
from app.services.fidelizacion import acreditar_sello_pedido
from app.services.mercadopago import MercadoPagoError, crear_preferencia
from app.services.misiones import verificar_misiones_actividad
from app.services.whatsapp import (
    enviar_whatsapp_cotizacion_lista,
    enviar_whatsapp_en_produccion,
    enviar_whatsapp_pago_confirmado,
    enviar_whatsapp_pedido_listo,
)

router = APIRouter(prefix="/pedidos", tags=["pedidos"])

ROLES_GESTION_PEDIDOS = (
    RoleName.SUPERADMIN,
    RoleName.COMERCIAL,
    RoleName.ATENCION_CLIENTE,
    RoleName.FINANZAS,
)

ROLES_ETIQUETAS_PEDIDOS = (RoleName.SUPERADMIN, RoleName.COMERCIAL, RoleName.CRM)


# Texto de la notificación push por cada estado "informativo" para el
# cliente (los que no tienen ya un mensaje más específico más abajo, como
# el pago confirmado). Estados sin entrada acá no disparan push.
TITULOS_PUSH_ESTADO: dict[EstadoPedido, str] = {
    EstadoPedido.EN_COTIZACION: "Estamos cotizando tu pedido",
    EstadoPedido.COTIZADO: "Tu cotización está lista",
    EstadoPedido.RECHAZADO: "Tu solicitud fue rechazada",
    EstadoPedido.EN_PRODUCCION: "Tu pedido entró en producción",
    EstadoPedido.LISTO: "Tu pedido está listo",
    EstadoPedido.ENTREGADO: "Tu pedido fue entregado",
    EstadoPedido.CANCELADO: "Tu pedido fue cancelado",
}


def _notificar_cambio_estado_push(db: Session, pedido: Pedido) -> None:
    titulo = TITULOS_PUSH_ESTADO.get(pedido.estado)
    if titulo is None:
        return
    enviar_push_cliente(
        db, pedido.cliente_id, titulo, f"Pedido {pedido.referencia}: {titulo.lower()}."
    )


def _query_base(db: Session):
    return select(Pedido).options(
        joinedload(Pedido.cliente),
        joinedload(Pedido.historial),
        joinedload(Pedido.pagos),
        joinedload(Pedido.items),
        joinedload(Pedido.cuotas),
    )


@router.get(
    "",
    response_model=list[PedidoResponse],
    dependencies=[Depends(require_roles(*ROLES_GESTION_PEDIDOS))],
)
def listar(
    cliente_email: str | None = Query(default=None),
    etiqueta: str | None = Query(default=None),
    orden_por: str = Query(default="fecha_desc", pattern="^(fecha_desc|fecha_asc|prioridad_desc)$"),
    db: Session = Depends(get_db),
) -> list[PedidoResponse]:
    stmt = _query_base(db)
    if cliente_email:
        stmt = stmt.join(Cliente).where(Cliente.email.ilike(cliente_email))
    if etiqueta:
        stmt = stmt.where(Pedido.etiquetas.any(etiqueta))
    if orden_por == "fecha_asc":
        stmt = stmt.order_by(Pedido.created_at.asc())
    elif orden_por == "prioridad_desc":
        # Más urgentes primero; entre pedidos con la misma prioridad, el que
        # entra antes en la fila (fecha más próxima/antigua primero).
        stmt = stmt.order_by(Pedido.prioridad.desc(), Pedido.created_at.asc())
    else:
        stmt = stmt.order_by(Pedido.created_at.desc())
    pedidos = db.scalars(stmt).unique().all()
    return [PedidoResponse.from_model(p) for p in pedidos]


@router.patch(
    "/{pedido_id}/prioridad",
    response_model=PedidoResponse,
    dependencies=[Depends(require_roles(RoleName.SUPERADMIN, RoleName.COMERCIAL, RoleName.PRODUCCION))],
)
def actualizar_prioridad(
    pedido_id: str, payload: ActualizarPrioridadPedidoRequest, db: Session = Depends(get_db)
) -> PedidoResponse:
    pedido = _obtener_o_404(db, pedido_id)
    pedido.prioridad = payload.prioridad
    db.add(pedido)
    db.commit()
    return PedidoResponse.from_model(_obtener_o_404(db, pedido_id))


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


def _aplicar_descuento_referido(
    db: Session, cliente: Cliente, codigo_referido_input: str | None, total: float, pedido: Pedido
) -> tuple[float, bool]:
    """Aplica el 5% de descuento por referido a `total` si corresponde, y lo
    registra en ReferidoDescuento. Solo se aplica una vez por cliente (su
    primera compra con un código válido, enviado ahora o ya guardado desde
    el registro). Devuelve (total_final, si_se_aplicó)."""
    ya_aplicado = db.scalar(
        select(ReferidoDescuento.id).where(ReferidoDescuento.referido_id == cliente.id)
    )
    if ya_aplicado is not None:
        return total, False

    codigo = (codigo_referido_input or "").strip().upper()
    referidor = None
    if codigo:
        referidor = db.scalar(select(Cliente).where(Cliente.codigo_referido == codigo))
        if referidor is None or referidor.id == cliente.id:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "El código de referido no es válido.")
    elif cliente.referido_por_id is not None:
        referidor = db.get(Cliente, cliente.referido_por_id)

    if referidor is None:
        return total, False

    if cliente.referido_por_id is None:
        cliente.referido_por_id = referidor.id
        db.add(cliente)

    db.add(
        ReferidoDescuento(
            referidor_id=referidor.id,
            referido_id=cliente.id,
            pedido_id=pedido.id,
            descuento_pct=DESCUENTO_REFERIDO_PCT,
        )
    )
    return round(total * (1 - DESCUENTO_REFERIDO_PCT), 2), True


def _requerir_email_verificado(cliente: Cliente) -> None:
    if not cliente.email_verificado:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Verifica tu correo antes de comprar o pagar. Revisa tu bandeja de entrada.",
        )


def _aplicar_descuento_cliente(cliente: Cliente, monto: float) -> tuple[float, str]:
    """Aplica el descuento efectivo del cliente (personalizado, o si no el
    de su tier de club/fidelización; ver Cliente.descuento_efectivo_pct) a
    `monto`. Devuelve el monto final y una nota para el historial del pedido."""
    pct = cliente.descuento_efectivo_pct
    if not pct:
        return monto, ""
    final = round(monto * (1 - pct / 100), 2)
    return final, f" (con {pct}% de descuento de club aplicado)"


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
    if payload.puntosACanjear > cliente.puntos_saldo:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "No tienes suficientes puntos disponibles.")
    referencia = _generar_referencia_pedido()
    total_base = round(payload.precioUnitario * payload.cantidad, 2)
    recargo_pct, recargo_detalle, _ = calcular_recargo(
        db,
        tipo_pedido="tienda",
        fecha_entrega_deseada=None,
        cantidad_piezas=payload.cantidad,
        tipo_producto=payload.productoNombre,
    )
    total_con_descuento, nota_descuento = _aplicar_descuento_cliente(cliente, total_base)
    total = round(total_con_descuento * (1 + recargo_pct / 100), 2)
    pedido = Pedido(
        referencia=referencia,
        cliente_id=cliente.id,
        producto_slug=payload.productoSlug,
        producto_nombre=payload.productoNombre,
        cantidad=payload.cantidad,
        estado=EstadoPedido.COTIZADO,
        origen=OrigenPedido.TIENDA,
        total=total,
        recargo_dinamico_pct=recargo_pct or None,
        recargo_dinamico_detalle=recargo_detalle,
    )
    db.add(pedido)
    db.flush()
    total, descuento_aplicado = _aplicar_descuento_referido(
        db, cliente, payload.codigoReferido, total, pedido
    )
    pedido.total = total
    db.add(pedido)
    db.add(
        EventoHistorialPedido(
            pedido_id=pedido.id, estado=EstadoPedido.SOLICITADO, nota="Compra inmediata desde /tienda."
        )
    )
    if payload.puntosACanjear > 0:
        descuento_puntos = canjear_puntos(db, cliente, pedido, payload.puntosACanjear)
        pedido.total = max(0.0, round(pedido.total - descuento_puntos, 2))
        db.add(
            EventoHistorialPedido(
                pedido_id=pedido.id,
                estado=EstadoPedido.COTIZADO,
                nota=f"Canje de {payload.puntosACanjear} puntos: -${descuento_puntos:,.0f}".replace(",", "."),
            )
        )
    nota_cotizado = f"Precio fijo de tienda: ${pedido.total:,.0f}".replace(",", ".") + nota_descuento
    if recargo_pct:
        nota_cotizado += f" (incluye recargo dinámico +{recargo_pct:g}%: {recargo_detalle})"
    if descuento_aplicado:
        nota_cotizado += " (incluye 5% de descuento por referido)"
    db.add(EventoHistorialPedido(pedido_id=pedido.id, estado=EstadoPedido.COTIZADO, nota=nota_cotizado))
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
    if payload.puntosACanjear > cliente.puntos_saldo:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "No tienes suficientes puntos disponibles.")
    items = payload.items
    cantidad_total = sum(item.cantidad for item in items)
    if len(items) == 1:
        producto_slug = items[0].productoSlug
        producto_nombre = items[0].productoNombre
    else:
        producto_slug = "carrito"
        producto_nombre = f"{items[0].productoNombre} y {len(items) - 1} producto(s) más"

    recargo_pct, recargo_detalle, _ = calcular_recargo(
        db,
        tipo_pedido="tienda",
        fecha_entrega_deseada=None,
        cantidad_piezas=cantidad_total,
        tipo_producto=producto_nombre,
    )
    pct_descuento = cliente.descuento_efectivo_pct
    factor = 1 - pct_descuento / 100
    subtotales = [round(item.precioUnitario * item.cantidad * factor, 2) for item in items]
    total_con_descuento = round(sum(subtotales), 2)
    total = round(total_con_descuento * (1 + recargo_pct / 100), 2)
    nota_descuento = f" (con {pct_descuento}% de descuento de club aplicado)" if pct_descuento else ""

    referencia = _generar_referencia_pedido()
    pedido = Pedido(
        referencia=referencia,
        cliente_id=cliente.id,
        producto_slug=producto_slug,
        producto_nombre=producto_nombre,
        cantidad=cantidad_total,
        estado=EstadoPedido.COTIZADO,
        total=total,
        origen=OrigenPedido.TIENDA,
        recargo_dinamico_pct=recargo_pct or None,
        recargo_dinamico_detalle=recargo_detalle,
    )
    db.add(pedido)
    db.flush()
    for item, subtotal in zip(items, subtotales):
        precio_unitario_final = round(item.precioUnitario * factor, 2)
        db.add(
            ItemPedido(
                pedido_id=pedido.id,
                producto_slug=item.productoSlug,
                producto_nombre=item.productoNombre,
                cantidad=item.cantidad,
                precio_unitario=precio_unitario_final,
                subtotal=subtotal,
            )
        )
    total, descuento_aplicado = _aplicar_descuento_referido(
        db, cliente, payload.codigoReferido, total, pedido
    )
    pedido.total = total
    db.add(pedido)
    db.add(
        EventoHistorialPedido(
            pedido_id=pedido.id,
            estado=EstadoPedido.SOLICITADO,
            nota="Compra inmediata desde el carrito de /tienda.",
        )
    )
    if payload.puntosACanjear > 0:
        descuento_puntos = canjear_puntos(db, cliente, pedido, payload.puntosACanjear)
        pedido.total = max(0.0, round(pedido.total - descuento_puntos, 2))
        db.add(
            EventoHistorialPedido(
                pedido_id=pedido.id,
                estado=EstadoPedido.COTIZADO,
                nota=f"Canje de {payload.puntosACanjear} puntos: -${descuento_puntos:,.0f}".replace(",", "."),
            )
        )
    nota_cotizado = f"Precio fijo de tienda: ${pedido.total:,.0f}".replace(",", ".") + nota_descuento
    if recargo_pct:
        nota_cotizado += f" (incluye recargo dinámico +{recargo_pct:g}%: {recargo_detalle})"
    if descuento_aplicado:
        nota_cotizado += " (incluye 5% de descuento por referido)"
    db.add(EventoHistorialPedido(pedido_id=pedido.id, estado=EstadoPedido.COTIZADO, nota=nota_cotizado))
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


@router.get("/track/{token}", response_model=PedidoTrackingResponse)
def rastrear(token: str, db: Session = Depends(get_db)) -> PedidoTrackingResponse:
    """Público, sin login: para el link que el cliente recibe por WhatsApp
    o email. Solo expone estado/historial/envío, nunca email ni montos."""
    try:
        token_uuid = uuid.UUID(token)
    except ValueError:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pedido no encontrado.")
    pedido = db.scalar(_query_base(db).where(Pedido.token_tracking == token_uuid))
    if pedido is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pedido no encontrado.")
    envio = db.scalar(select(Envio).where(Envio.pedido_id == pedido.id))
    return PedidoTrackingResponse.from_model(pedido, envio)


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
            pedido.cliente.email,
            pedido.cliente.nombre,
            pedido.referencia,
            float(pedido.total),
            str(pedido.token_tracking),
        )
        enviar_whatsapp_cotizacion_lista(
            pedido.cliente.telefono, pedido.cliente.nombre, pedido.referencia, float(pedido.total)
        )
    elif payload.estado == EstadoPedido.EN_PRODUCCION:
        enviar_whatsapp_en_produccion(pedido.cliente.telefono, pedido.cliente.nombre, pedido.referencia)
    elif payload.estado == EstadoPedido.LISTO:
        enviar_pedido_listo(
            pedido.cliente.email, pedido.cliente.nombre, pedido.referencia, str(pedido.token_tracking)
        )
        enviar_whatsapp_pedido_listo(pedido.cliente.telefono, pedido.cliente.nombre, pedido.referencia)
    _notificar_cambio_estado_push(db, pedido)

    return PedidoResponse.from_model(_obtener_o_404(db, pedido_id))


@router.put("/{pedido_id}/etiquetas", response_model=PedidoResponse)
def actualizar_etiquetas(
    pedido_id: str,
    payload: ActualizarEtiquetasPedidoRequest,
    request: Request,
    actor: User = Depends(require_roles(*ROLES_ETIQUETAS_PEDIDOS)),
    db: Session = Depends(get_db),
) -> PedidoResponse:
    pedido = _obtener_o_404(db, pedido_id)
    pedido.etiquetas = payload.etiquetas
    db.add(pedido)
    registrar_auditoria(
        db,
        actor=actor,
        accion="PEDIDO_ETIQUETAS_ACTUALIZADAS",
        entidad="Pedido",
        entidad_id=str(pedido.id),
        detalle=f"{pedido.referencia}: etiquetas -> {', '.join(payload.etiquetas) or '(ninguna)'}",
        ip=client_ip(request),
    )
    db.commit()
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


@router.get("/{pedido_id}/cuotas/opciones", response_model=ElegibilidadCuotasResponse)
def opciones_plan_cuotas(
    pedido_id: str,
    cliente: Cliente = Depends(get_current_cliente),
    db: Session = Depends(get_db),
) -> ElegibilidadCuotasResponse:
    """Si este pedido puede ofrecer pago en cuotas en el checkout: cotización
    aprobada (COTIZADO), sin ningún pago iniciado todavía, sin un plan de
    cuotas ya creado, y el total (con envío) supera el mínimo configurado."""
    pedido = _obtener_o_404(db, pedido_id)
    if pedido.cliente_id != cliente.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pedido no encontrado.")

    config = obtener_configuracion_pagos(db)
    elegible = (
        config.cuotas_habilitado
        and pedido.estado == EstadoPedido.COTIZADO
        and pedido.total is not None
        and not pedido.pagos
        and not pedido.cuotas
        and _total_con_envio(pedido) >= float(config.cuotas_monto_minimo)
    )
    return ElegibilidadCuotasResponse(elegible=elegible, cuotasMaximas=config.cuotas_maximas)


@router.post("/{pedido_id}/cuotas", response_model=PedidoResponse, status_code=status.HTTP_201_CREATED)
def crear_plan_cuotas(
    pedido_id: str,
    payload: CrearPlanCuotasRequest,
    cliente: Cliente = Depends(get_current_cliente),
    db: Session = Depends(get_db),
) -> PedidoResponse:
    """El cliente elige pagar este pedido en N cuotas en vez de completo
    (solo antes de iniciar cualquier pago, ver opciones_plan_cuotas). Crea
    las N cuotas (montos iguales, salvo la última que absorbe el redondeo)
    con vencimientos espaciados DIAS_ENTRE_CUOTAS días, la primera venciendo
    hoy. A partir de acá, cada cuota se paga desde el checkout normal
    (POST /pago, /pago/mercadopago) igual que un adelanto/saldo."""
    pedido = _obtener_o_404(db, pedido_id)
    if pedido.cliente_id != cliente.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pedido no encontrado.")
    if pedido.total is None:
        raise HTTPException(status.HTTP_409_CONFLICT, "El pedido no tiene un total definido.")
    if pedido.estado != EstadoPedido.COTIZADO:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Solo puedes elegir pago en cuotas con la cotización recién aprobada."
        )
    if pedido.pagos or pedido.cuotas:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Este pedido ya tiene un pago o un plan de cuotas en curso."
        )

    config = obtener_configuracion_pagos(db)
    total_con_envio = _total_con_envio(pedido)
    if not config.cuotas_habilitado or total_con_envio < float(config.cuotas_monto_minimo):
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Este pedido no alcanza el monto mínimo para pagar en cuotas."
        )
    if payload.numeroCuotas > config.cuotas_maximas:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            f"Como máximo se pueden pagar {config.cuotas_maximas} cuotas.",
        )

    n = payload.numeroCuotas
    monto_cuota = round(total_con_envio / n, 2)
    ahora = datetime.now(timezone.utc)
    montos = [monto_cuota] * (n - 1)
    montos.append(round(total_con_envio - monto_cuota * (n - 1), 2))
    for numero, monto in enumerate(montos, start=1):
        db.add(
            CuotaPedido(
                pedido_id=pedido.id,
                numero=numero,
                monto=monto,
                vencimiento=ahora + timedelta(days=DIAS_ENTRE_CUOTAS * (numero - 1)),
            )
        )
    db.add(
        EventoHistorialPedido(
            pedido_id=pedido.id,
            estado=pedido.estado,
            nota=f"Cliente eligió pagar en {n} cuotas.",
        )
    )
    db.commit()
    return PedidoResponse.from_model(_obtener_o_404(db, pedido_id))


def _habilitado(metodo: MetodoPago) -> bool:
    if metodo == MetodoPago.MERCADOPAGO:
        return settings.mercadopago_habilitado
    if metodo == MetodoPago.FLOW:
        return settings.flow_habilitado
    return metodo in METODOS_PAGO_HABILITADOS


def _total_pagado(pedido: Pedido) -> float:
    """Suma de lo que cada pago ya confirmado SALDA del total del pedido
    (monto_saldado: el monto nominal, sin el descuento por transferencia —
    ver PagoPedido.monto_saldado), no de lo que el cliente pagó en dólares
    reales. Incluye pagos online (adelanto/saldo/completo) y manuales (ver
    TipoPago.MANUAL, registrados por Jefa con comprobante cuando el
    cliente pagó fuera de la plataforma, p.ej. por WhatsApp). Puede haber
    más de 2 pagos por pedido."""
    return round(sum(float(p.monto_saldado) for p in pedido.pagos if p.confirmado_en is not None), 2)


def _saldo_pendiente(pedido: Pedido) -> float:
    return round(_total_con_envio(pedido) - _total_pagado(pedido), 2)


def _siguiente_cuota_pendiente(pedido: Pedido) -> tuple[CuotaPedido, float] | None:
    """Si el pedido tiene un plan de cuotas (ver CuotaPedido), la próxima
    cuota con saldo pendiente y cuánto falta pagar de ella: se calcula
    comparando el acumulado de cuotas (en orden) con lo que el pedido ya
    tiene pagado en total, igual que _etapa_pago_pendiente hace con el
    adelanto. Si ninguna cuota tiene saldo pendiente (todas cubiertas) o el
    pedido no tiene plan de cuotas, retorna None."""
    cuotas = sorted(pedido.cuotas, key=lambda c: c.numero)
    if not cuotas:
        return None
    pagado = _total_pagado(pedido)
    acumulado = 0.0
    for cuota in cuotas:
        acumulado = round(acumulado + float(cuota.monto), 2)
        pendiente = round(acumulado - pagado, 2)
        if pendiente > 0:
            return cuota, pendiente
    return None


def _etapa_pago_pendiente(db: Session, pedido: Pedido) -> tuple[TipoPago, float] | None:
    """Qué puede pagar el cliente AHORA desde el checkout online (y cuánto),
    o None si no corresponde ofrecerle un pago en este momento. Si el pedido
    tiene un plan de pago en cuotas (ver CuotaPedido), eso manda sobre
    cualquier otra regla: se ofrece la próxima cuota pendiente, sin importar
    el origen o el estado. Si no, Tienda (origen=TIENDA) siempre es 1 sola
    etapa (COMPLETO, 100%, antes de producción). Personalizado son 2 puntos:
    el adelanto al aprobar la cotización (COTIZADO) y el saldo al recibir el
    producto (ENTREGADO); el monto de cada uno se ajusta a lo que ya se haya
    pagado (incluyendo pagos manuales registrados por Jefa fuera de la
    plataforma), así que puede quedar en $0 si Jefa ya cobró esa parte por
    otro medio."""
    saldo = _saldo_pendiente(pedido)
    if saldo <= 0:
        return None

    if pedido.cuotas:
        siguiente = _siguiente_cuota_pendiente(pedido)
        if siguiente is None:
            return None
        _cuota, monto_pendiente = siguiente
        return TipoPago.CUOTA, min(monto_pendiente, saldo)

    if pedido.origen == OrigenPedido.TIENDA:
        if pedido.estado != EstadoPedido.COTIZADO:
            return None
        return TipoPago.COMPLETO, saldo

    # PERSONALIZADO.
    if pedido.estado == EstadoPedido.COTIZADO:
        pct = float(obtener_configuracion_pagos(db).adelanto_pedido_personalizado_pct)
        objetivo_adelanto = round(_total_con_envio(pedido) * pct, 2)
        pendiente_adelanto = round(objetivo_adelanto - _total_pagado(pedido), 2)
        if pendiente_adelanto <= 0:
            # El adelanto ya está cubierto (normalmente con un pago manual);
            # lo que queda se paga al llegar a ENTREGADO.
            return None
        return TipoPago.ADELANTO, min(pendiente_adelanto, saldo)
    if pedido.estado == EstadoPedido.ENTREGADO:
        return TipoPago.SALDO, saldo
    return None


def _recalcular_estado_pago(pedido: Pedido) -> EstadoPedido:
    """Estado del pedido según cuánto se ha pagado en total (online +
    manual), sin importar en cuántos pagos se dividió."""
    if _saldo_pendiente(pedido) > 0:
        return EstadoPedido.PAGADO_PARCIALMENTE
    return EstadoPedido.PAGADO if pedido.origen == OrigenPedido.TIENDA else EstadoPedido.PAGADO_COMPLETO


def _referencia_pago(pedido: Pedido, tipo: TipoPago) -> str:
    if tipo == TipoPago.CUOTA:
        siguiente = _siguiente_cuota_pendiente(pedido)
        numero = siguiente[0].numero if siguiente else len(pedido.cuotas)
        return f"PAG-{pedido.referencia}-CUOTA{numero}"
    sufijo = {
        TipoPago.COMPLETO: "",
        TipoPago.ADELANTO: "-ADE",
        TipoPago.SALDO: "-SALDO",
        TipoPago.MANUAL: f"-MAN{sum(1 for p in pedido.pagos if p.tipo == TipoPago.MANUAL) + 1}",
    }[tipo]
    return f"PAG-{pedido.referencia}{sufijo}"


@router.get("/{pedido_id}/pago/opciones", response_model=OpcionesPagoResponse)
def opciones_pago(
    pedido_id: str,
    cliente: Cliente = Depends(get_current_cliente),
    db: Session = Depends(get_db),
) -> OpcionesPagoResponse:
    """Precio final por cada medio de pago para la etapa de pago pendiente
    (adelanto, saldo, o 100% en tienda): transferencia tiene descuento
    porque evita la comisión de pasarela (ver DESCUENTO_TRANSFERENCIA)."""
    pedido = _obtener_o_404(db, pedido_id)
    if pedido.cliente_id != cliente.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pedido no encontrado.")
    if pedido.total is None:
        raise HTTPException(status.HTTP_409_CONFLICT, "El pedido no tiene un total definido.")

    etapa = _etapa_pago_pendiente(db, pedido)
    if etapa is None:
        raise HTTPException(status.HTTP_409_CONFLICT, "Este pedido ya está completamente pagado.")
    tipo, monto_etapa = etapa

    descuento_transferencia = float(obtener_configuracion_pagos(db).descuento_transferencia_pct)
    monto_transferencia = round(monto_etapa * (1 - descuento_transferencia), 2)
    cuota_numero = None
    if tipo == TipoPago.CUOTA:
        siguiente = _siguiente_cuota_pendiente(pedido)
        cuota_numero = siguiente[0].numero if siguiente else None
    return OpcionesPagoResponse(
        etapa=tipo,
        totalBase=monto_etapa,
        totalPedido=_total_con_envio(pedido),
        descuentoTransferenciaPct=descuento_transferencia,
        cuotaNumero=cuota_numero,
        cuotasTotal=len(pedido.cuotas) or None,
        opciones=[
            OpcionPagoResponse(
                metodo=MetodoPago.TRANSFERENCIA, habilitado=True, monto=monto_transferencia
            ),
            OpcionPagoResponse(
                metodo=MetodoPago.MERCADOPAGO,
                habilitado=_habilitado(MetodoPago.MERCADOPAGO),
                monto=monto_etapa,
            ),
            OpcionPagoResponse(
                metodo=MetodoPago.FLOW, habilitado=_habilitado(MetodoPago.FLOW), monto=monto_etapa
            ),
        ],
    )


def _validar_pedido_para_pago(
    db: Session, pedido_id: str, cliente: Cliente
) -> tuple[Pedido, TipoPago, float]:
    _requerir_email_verificado(cliente)
    pedido = _obtener_o_404(db, pedido_id)
    if pedido.cliente_id != cliente.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pedido no encontrado.")
    if pedido.total is None:
        raise HTTPException(status.HTTP_409_CONFLICT, "El pedido no tiene un total definido.")

    etapa = _etapa_pago_pendiente(db, pedido)
    if etapa is None:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Este pedido no tiene un pago pendiente en este momento."
        )
    tipo, monto_etapa = etapa
    return pedido, tipo, monto_etapa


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
    pedido, tipo, monto_etapa = _validar_pedido_para_pago(db, pedido_id, cliente)
    if payload.metodo != MetodoPago.TRANSFERENCIA or not _habilitado(payload.metodo):
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY, "Este método de pago todavía no está disponible."
        )

    referencia = _referencia_pago(pedido, tipo)
    descuento_transferencia = float(obtener_configuracion_pagos(db).descuento_transferencia_pct)
    monto = round(monto_etapa * (1 - descuento_transferencia), 2)
    instrucciones = _instrucciones_transferencia(monto, referencia)

    pago = PagoPedido(
        pedido_id=pedido.id,
        tipo=tipo,
        metodo=payload.metodo,
        monto=monto,
        monto_saldado=monto_etapa,
        referencia=referencia,
        instrucciones=instrucciones,
    )
    pedido.estado = EstadoPedido.PENDIENTE_PAGO
    evento = EventoHistorialPedido(
        pedido_id=pedido.id,
        estado=EstadoPedido.PENDIENTE_PAGO,
        nota=f"Cliente seleccionó {payload.metodo.value.lower()} como método de pago ({tipo.value.lower()}).",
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
    pedido, tipo, monto_etapa = _validar_pedido_para_pago(db, pedido_id, cliente)

    referencia = _referencia_pago(pedido, tipo)
    monto = monto_etapa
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
        tipo=tipo,
        metodo=MetodoPago.MERCADOPAGO,
        monto=monto,
        monto_saldado=monto_etapa,
        referencia=referencia,
        instrucciones="Pago gestionado por Mercado Pago. Se confirmará automáticamente al aprobarse.",
    )
    pedido.estado = EstadoPedido.PENDIENTE_PAGO
    evento = EventoHistorialPedido(
        pedido_id=pedido.id,
        estado=EstadoPedido.PENDIENTE_PAGO,
        nota=f"Cliente seleccionó mercadopago como método de pago ({tipo.value.lower()}).",
    )
    db.add(pago)
    db.add(evento)
    db.add(pedido)
    db.commit()
    return MercadoPagoPreferenceResponse(initPoint=init_point)


def _pago_pendiente(pedido: Pedido) -> PagoPedido | None:
    return next((p for p in pedido.pagos if p.confirmado_en is None), None)


EXTENSIONES_COMPROBANTE_PERMITIDAS = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}
TAMANO_MAXIMO_COMPROBANTE_BYTES = 8 * 1024 * 1024


def _directorio_comprobantes() -> Path:
    directorio = Path(settings.upload_dir) / "comprobantes"
    directorio.mkdir(parents=True, exist_ok=True)
    return directorio


async def _guardar_comprobante(archivo: UploadFile) -> str:
    """Jefa debe adjuntar un comprobante (captura de la transferencia, etc.)
    para constatar cualquier pago que confirma o registra manualmente (ver
    POST .../confirmar-pago y POST .../pagos/manual)."""
    extension = EXTENSIONES_COMPROBANTE_PERMITIDAS.get(archivo.content_type or "")
    if extension is None:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "Formato de comprobante no soportado (solo JPG, PNG o WEBP)."
        )
    contenido = await archivo.read()
    if len(contenido) > TAMANO_MAXIMO_COMPROBANTE_BYTES:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "El comprobante supera el tamaño máximo de 8 MB.")

    nombre = f"{uuid.uuid4()}{extension}"
    (_directorio_comprobantes() / nombre).write_bytes(contenido)
    return f"/uploads/comprobantes/{nombre}"


@router.post(
    "/{pedido_id}/confirmar-pago",
    response_model=PedidoResponse,
)
async def confirmar_pago(
    pedido_id: str,
    request: Request,
    comprobante: UploadFile = File(...),
    nota: str | None = Form(default=None, max_length=500),
    actor: User = Depends(require_roles(*ROLES_GESTION_PEDIDOS)),
    db: Session = Depends(get_db),
) -> PedidoResponse:
    """Confirma el pago que el cliente ya inició desde el checkout online
    (estado PENDIENTE_PAGO). Jefa debe adjuntar el comprobante (pantallazo
    de la transferencia, etc.) para constatarlo antes de confirmarlo."""
    pedido = _obtener_o_404(db, pedido_id)
    pago = _pago_pendiente(pedido)
    if pedido.estado != EstadoPedido.PENDIENTE_PAGO or pago is None:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Este pedido no tiene un pago pendiente de confirmación."
        )

    pago.confirmado_en = datetime.now(timezone.utc)
    pago.nota_confirmacion = nota
    pago.comprobante_url = await _guardar_comprobante(comprobante)
    pedido.estado = _recalcular_estado_pago(pedido)
    acreditar_puntos_pedido(db, pedido)
    evento = EventoHistorialPedido(pedido_id=pedido.id, estado=pedido.estado, nota=nota or "Pago confirmado.")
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
    if pedido.estado in (EstadoPedido.PAGADO, EstadoPedido.PAGADO_COMPLETO):
        verificar_misiones_actividad(db, pedido.cliente_id)
    db.commit()

    enviar_pago_confirmado(
        pedido.cliente.email, pedido.cliente.nombre, pedido.referencia, str(pedido.token_tracking)
    )
    enviar_whatsapp_pago_confirmado(pedido.cliente.telefono, pedido.cliente.nombre, pedido.referencia)
    notificar_equipo_pago_confirmado(pedido.referencia, pedido.cliente.nombre, pedido.total)
    enviar_push_cliente(
        db, pedido.cliente_id, "Pago confirmado", f"Pedido {pedido.referencia}: recibimos tu pago."
    )

    return PedidoResponse.from_model(_obtener_o_404(db, pedido_id))


@router.post(
    "/{pedido_id}/pagos/manual",
    response_model=PedidoResponse,
    status_code=status.HTTP_201_CREATED,
)
async def registrar_pago_manual(
    pedido_id: str,
    request: Request,
    monto: float = Form(..., gt=0),
    comprobante: UploadFile = File(...),
    metodo: MetodoPago = Form(default=MetodoPago.TRANSFERENCIA),
    nota: str | None = Form(default=None, max_length=500),
    actor: User = Depends(require_roles(*ROLES_GESTION_PEDIDOS)),
    db: Session = Depends(get_db),
) -> PedidoResponse:
    """Jefa registra un pago que recibió fuera de la plataforma (WhatsApp,
    transferencia directa acordada por fuera): puede ser cualquier monto
    (no necesariamente el adelanto o el saldo completo) y queda confirmado
    de inmediato, pero exige comprobante. Se puede registrar en cualquier
    estado del pedido (no bloquea el avance manual de etapas aunque el
    cliente no haya pagado todavía dentro de la plataforma)."""
    pedido = _obtener_o_404(db, pedido_id)
    if pedido.total is None:
        raise HTTPException(status.HTTP_409_CONFLICT, "El pedido no tiene un total definido.")
    saldo = _saldo_pendiente(pedido)
    if saldo <= 0:
        raise HTTPException(status.HTTP_409_CONFLICT, "Este pedido ya está completamente pagado.")
    if round(monto, 2) > saldo + 0.01:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            f"El monto excede el saldo pendiente (${saldo:,.0f}).".replace(",", "."),
        )

    comprobante_url = await _guardar_comprobante(comprobante)
    ahora = datetime.now(timezone.utc)
    pago = PagoPedido(
        tipo=TipoPago.MANUAL,
        metodo=metodo,
        monto=round(monto, 2),
        monto_saldado=round(monto, 2),
        referencia=_referencia_pago(pedido, TipoPago.MANUAL),
        instrucciones="Pago registrado manualmente por el equipo (fuera de la plataforma).",
        creado_en=ahora,
        confirmado_en=ahora,
        nota_confirmacion=nota,
        comprobante_url=comprobante_url,
    )
    pedido.pagos.append(pago)
    db.flush()
    pedido.estado = _recalcular_estado_pago(pedido)
    acreditar_puntos_pedido(db, pedido)
    evento = EventoHistorialPedido(
        pedido_id=pedido.id,
        estado=pedido.estado,
        nota=nota or f"Pago manual registrado: ${monto:,.0f}".replace(",", "."),
    )
    db.add(evento)
    db.add(pedido)
    registrar_auditoria(
        db,
        actor=actor,
        accion="PEDIDO_PAGO_CONFIRMADO",
        entidad="Pedido",
        entidad_id=str(pedido.id),
        detalle=f"{pedido.referencia}: pago manual de ${monto:,.0f} registrado.".replace(",", "."),
        ip=client_ip(request),
    )
    if pedido.estado in (EstadoPedido.PAGADO, EstadoPedido.PAGADO_COMPLETO):
        verificar_misiones_actividad(db, pedido.cliente_id)
    db.commit()
    enviar_push_cliente(
        db, pedido.cliente_id, "Pago registrado", f"Pedido {pedido.referencia}: registramos tu pago."
    )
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
    acreditar_sello_pedido(db, pedido)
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
