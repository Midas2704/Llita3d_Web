import math

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import get_current_cliente, require_roles
from app.db.base import get_db
from app.models.comercial import Cliente, EstadoPedido, Pedido
from app.models.puntos import ConfiguracionPuntos, MovimientoPuntos, TipoMovimientoPuntos
from app.models.rbac import RoleName
from app.schemas.puntos import (
    ActualizarConfiguracionPuntosRequest,
    ConfiguracionPuntosResponse,
    MisPuntosResponse,
    MovimientoPuntosResponse,
    RankingClienteResponse,
)

router = APIRouter(prefix="/puntos", tags=["puntos"])
router_admin = APIRouter(prefix="/admin/puntos", tags=["puntos"])

ROLES_GESTION_PUNTOS = (RoleName.SUPERADMIN, RoleName.COMERCIAL)
ROLES_LECTURA_PUNTOS = (RoleName.SUPERADMIN, RoleName.COMERCIAL, RoleName.CRM)

# Estados en los que un pedido se considera 100% pagado (ver EstadoPedido):
# PAGADO = tienda/compra directa (1 sola etapa). PAGADO_COMPLETO = pedido
# personalizado tras pagar adelanto + saldo. PAGADO_PARCIALMENTE (solo el
# adelanto) no acumula todavía.
ESTADOS_PAGO_COMPLETO = (EstadoPedido.PAGADO, EstadoPedido.PAGADO_COMPLETO)


def _asegurar_configuracion(db: Session) -> ConfiguracionPuntos:
    config = db.get(ConfiguracionPuntos, "global")
    if config is not None:
        return config
    config = ConfiguracionPuntos(id="global")
    db.add(config)
    try:
        db.commit()
    except IntegrityError:
        # Otra request concurrente ya sembró la fila; no es un error real.
        db.rollback()
    return db.get(ConfiguracionPuntos, "global")


def _config_response(config: ConfiguracionPuntos) -> ConfiguracionPuntosResponse:
    return ConfiguracionPuntosResponse(
        clpPorPunto=float(config.clp_por_punto),
        valorPuntoClp=float(config.valor_punto_clp),
        activo=config.activo,
    )


def calcular_puntos_acumulados(total: float, config: ConfiguracionPuntos) -> int:
    if not config.activo or total <= 0:
        return 0
    return math.floor(total / float(config.clp_por_punto))


def acreditar_puntos_pedido(db: Session, pedido: Pedido) -> None:
    """Acredita puntos por un pedido recién pagado por completo (ver
    ESTADOS_PAGO_COMPLETO). Idempotente: si ya existe una acumulación para
    este pedido (p. ej. el webhook de Mercado Pago llega más de una vez, o
    el pedido pasa dos veces por un estado "pagado"), no vuelve a acreditar.
    No hace commit: el caller ya hace el commit de todo el cambio de estado.
    """
    if pedido.estado not in ESTADOS_PAGO_COMPLETO or pedido.total is None:
        return
    ya_acreditado = db.scalar(
        select(MovimientoPuntos.id).where(
            MovimientoPuntos.pedido_id == pedido.id,
            MovimientoPuntos.tipo == TipoMovimientoPuntos.ACUMULACION,
        )
    )
    if ya_acreditado is not None:
        return

    config = _asegurar_configuracion(db)
    puntos = calcular_puntos_acumulados(float(pedido.total), config)
    if puntos <= 0:
        return

    cliente = pedido.cliente
    cliente.puntos_saldo += puntos
    db.add(
        MovimientoPuntos(
            cliente_id=cliente.id,
            pedido_id=pedido.id,
            tipo=TipoMovimientoPuntos.ACUMULACION,
            puntos=puntos,
            nota=f"Puntos por pedido {pedido.referencia}.",
        )
    )
    db.add(cliente)


def canjear_puntos(db: Session, cliente: Cliente, pedido: Pedido, puntos_a_canjear: int) -> float:
    """Descuenta `puntos_a_canjear` del saldo del cliente y registra el
    canje contra el pedido (ya debe existir, con id asignado). Devuelve el
    descuento en CLP a restar del total. No valida el saldo disponible (lo
    hace el caller antes de crear el pedido); no hace commit."""
    if puntos_a_canjear <= 0:
        return 0.0
    config = _asegurar_configuracion(db)
    descuento = round(puntos_a_canjear * float(config.valor_punto_clp), 2)
    cliente.puntos_saldo -= puntos_a_canjear
    db.add(
        MovimientoPuntos(
            cliente_id=cliente.id,
            pedido_id=pedido.id,
            tipo=TipoMovimientoPuntos.CANJE,
            puntos=-puntos_a_canjear,
            nota=f"Canje en pedido {pedido.referencia}.",
        )
    )
    db.add(cliente)
    return descuento


@router.get("/config", response_model=ConfiguracionPuntosResponse)
def obtener_configuracion_publica(db: Session = Depends(get_db)) -> ConfiguracionPuntosResponse:
    """Público: la tasa de canje se necesita en el checkout (/carrito) para
    mostrar cuánto descuento da el saldo de puntos del cliente, sin
    requerir rol de staff."""
    return _config_response(_asegurar_configuracion(db))


@router.get("/mios", response_model=MisPuntosResponse)
def obtener_mis_puntos(
    cliente: Cliente = Depends(get_current_cliente), db: Session = Depends(get_db)
) -> MisPuntosResponse:
    config = _asegurar_configuracion(db)
    movimientos = db.scalars(
        select(MovimientoPuntos)
        .where(MovimientoPuntos.cliente_id == cliente.id)
        .order_by(MovimientoPuntos.creado_en.desc())
    ).all()
    historial = []
    for m in movimientos:
        pedido = db.get(Pedido, m.pedido_id) if m.pedido_id else None
        historial.append(
            MovimientoPuntosResponse(
                id=str(m.id),
                tipo=m.tipo,
                puntos=m.puntos,
                nota=m.nota,
                pedidoReferencia=pedido.referencia if pedido else None,
                creadoEn=m.creado_en,
            )
        )
    return MisPuntosResponse(
        saldo=cliente.puntos_saldo, valorPuntoClp=float(config.valor_punto_clp), historial=historial
    )


@router_admin.get(
    "/config",
    response_model=ConfiguracionPuntosResponse,
    dependencies=[Depends(require_roles(*ROLES_GESTION_PUNTOS))],
)
def obtener_configuracion_admin(db: Session = Depends(get_db)) -> ConfiguracionPuntosResponse:
    return _config_response(_asegurar_configuracion(db))


@router_admin.put(
    "/config",
    response_model=ConfiguracionPuntosResponse,
    dependencies=[Depends(require_roles(*ROLES_GESTION_PUNTOS))],
)
def actualizar_configuracion(
    payload: ActualizarConfiguracionPuntosRequest, db: Session = Depends(get_db)
) -> ConfiguracionPuntosResponse:
    config = _asegurar_configuracion(db)
    config.clp_por_punto = payload.clpPorPunto
    config.valor_punto_clp = payload.valorPuntoClp
    config.activo = payload.activo
    db.add(config)
    db.commit()
    db.refresh(config)
    return _config_response(config)


@router_admin.get(
    "/ranking",
    response_model=list[RankingClienteResponse],
    dependencies=[Depends(require_roles(*ROLES_LECTURA_PUNTOS))],
)
def obtener_ranking(limite: int = 20, db: Session = Depends(get_db)) -> list[RankingClienteResponse]:
    limite = max(1, min(limite, 100))
    clientes = db.scalars(
        select(Cliente).where(Cliente.puntos_saldo > 0).order_by(Cliente.puntos_saldo.desc()).limit(limite)
    ).all()
    return [
        RankingClienteResponse(
            clienteId=str(c.id), nombre=c.nombre, email=c.email, puntosSaldo=c.puntos_saldo
        )
        for c in clientes
    ]
