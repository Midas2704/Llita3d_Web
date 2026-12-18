import random
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.api.deps import Principal, get_current_cliente, get_current_principal, require_roles
from app.core.audit import registrar_auditoria
from app.core.rate_limit import client_ip
from app.db.base import get_db
from app.models.comercial import (
    METODOS_PAGO_HABILITADOS,
    CalificacionPedido,
    Cliente,
    EstadoPedido,
    EventoHistorialPedido,
    PagoPedido,
    Pedido,
)
from app.models.rbac import RoleName, User
from app.schemas.comercial import (
    ActualizarEstadoPedidoRequest,
    CalificarPedidoRequest,
    CompraDirectaRequest,
    ConfirmarPagoRequest,
    CrearPedidoRequest,
    IniciarPagoRequest,
    PedidoResponse,
)

router = APIRouter(prefix="/pedidos", tags=["pedidos"])

ROLES_GESTION_PEDIDOS = (
    RoleName.SUPERADMIN,
    RoleName.COMERCIAL,
    RoleName.ATENCION_CLIENTE,
    RoleName.FINANZAS,
)


def _query_base(db: Session):
    return select(Pedido).options(
        joinedload(Pedido.cliente), joinedload(Pedido.historial), joinedload(Pedido.pago)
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
    return PedidoResponse.from_model(_obtener_o_404(db, pedido_id))


@router.post("/{pedido_id}/pago", response_model=PedidoResponse)
def iniciar_pago(
    pedido_id: str,
    payload: IniciarPagoRequest,
    cliente: Cliente = Depends(get_current_cliente),
    db: Session = Depends(get_db),
) -> PedidoResponse:
    pedido = _obtener_o_404(db, pedido_id)
    if pedido.cliente_id != cliente.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pedido no encontrado.")
    if payload.metodo not in METODOS_PAGO_HABILITADOS:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY, "Este método de pago todavía no está disponible."
        )
    if pedido.estado != EstadoPedido.COTIZADO:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Este pedido no tiene una cotización aprobada lista para pago."
        )
    if pedido.total is None:
        raise HTTPException(status.HTTP_409_CONFLICT, "El pedido no tiene un total definido.")

    referencia = f"PAG-{pedido.referencia}"
    instrucciones = _instrucciones_transferencia(float(pedido.total), referencia)

    pago = PagoPedido(
        pedido_id=pedido.id,
        metodo=payload.metodo,
        monto=pedido.total,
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


# Datos bancarios de ejemplo. SUPUESTO: reemplazar por los datos reales de
# Llita.3D (RUT/razón social aún no definidos) antes de publicar en producción.
_DATOS_TRANSFERENCIA = {
    "banco": "Banco Estado",
    "tipoCuenta": "Cuenta RUT",
    "numeroCuenta": "00000000000",
    "titular": "Por definir (RUT/razón social pendiente)",
    "rut": "Por definir",
    "email": "pagos@llita3d.cl",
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
