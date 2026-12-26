import random
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_cliente, require_roles
from app.db.base import get_db
from app.models.comercial import Cliente, EstadoPedido, EventoHistorialPedido, OrigenPedido, Pedido
from app.models.drops import Drop
from app.models.rbac import RoleName
from app.schemas.comercial import PedidoResponse
from app.schemas.drops import ActualizarDropRequest, ComprarDropRequest, CrearDropRequest, DropResponse

router = APIRouter(prefix="/drops", tags=["drops"])
router_admin = APIRouter(prefix="/admin/drops", tags=["drops"])

ROLES_DROPS = (RoleName.SUPERADMIN, RoleName.COMERCIAL)

COLUMNAS_ACTUALIZAR = {
    "titulo": "titulo",
    "descripcion": "descripcion",
    "fotoUrl": "foto_url",
    "precio": "precio",
    "unidadesDisponibles": "unidades_disponibles",
    "fechaLanzamiento": "fecha_lanzamiento",
    "activo": "activo",
    "productoTiendaId": "producto_tienda_id",
}


def _obtener_o_404(db: Session, drop_id: str) -> Drop:
    try:
        id_valido = uuid.UUID(drop_id)
    except ValueError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Drop no encontrado.") from exc
    drop = db.get(Drop, id_valido)
    if drop is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Drop no encontrado.")
    return drop


def _desactivar_otros(db: Session, excepto_id: uuid.UUID | None) -> None:
    """Solo un drop puede estar activo a la vez: al activar uno, se
    desactivan todos los demás."""
    stmt = select(Drop).where(Drop.activo.is_(True))
    if excepto_id is not None:
        stmt = stmt.where(Drop.id != excepto_id)
    for otro in db.scalars(stmt).all():
        otro.activo = False


@router.get("/activo", response_model=DropResponse)
def obtener_activo(db: Session = Depends(get_db)) -> DropResponse:
    """Público: el drop activo ahora mismo, o 404 si Jefa no ha activado
    ninguno (estado por defecto del sistema)."""
    drop = db.scalar(select(Drop).where(Drop.activo.is_(True)))
    if drop is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No hay un drop activo en este momento.")
    return DropResponse.from_model(drop)


def _requerir_email_verificado(cliente: Cliente) -> None:
    if not cliente.email_verificado:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Verifica tu correo antes de comprar. Revisa tu bandeja de entrada.",
        )


def _generar_referencia_pedido() -> str:
    yyyymmdd = datetime.now(timezone.utc).strftime("%Y%m%d")
    aleatorio = "".join(random.choices("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", k=5))
    return f"SOL-{yyyymmdd}-{aleatorio}"


def _pedido_response(db: Session, pedido_id: uuid.UUID) -> PedidoResponse:
    stmt = (
        select(Pedido)
        .options(
            joinedload(Pedido.cliente),
            joinedload(Pedido.historial),
            joinedload(Pedido.pagos),
            joinedload(Pedido.items),
        )
        .where(Pedido.id == pedido_id)
    )
    pedido = db.scalar(stmt)
    return PedidoResponse.from_model(pedido)


@router.post("/activo/comprar", response_model=PedidoResponse, status_code=status.HTTP_201_CREATED)
def comprar_activo(
    payload: ComprarDropRequest,
    cliente: Cliente = Depends(get_current_cliente),
    db: Session = Depends(get_db),
) -> PedidoResponse:
    """Cliente autenticado: compra inmediata del drop activo. Usa
    SELECT ... FOR UPDATE sobre la fila del drop para que dos compras
    simultáneas no dejen el stock en negativo, y crea el pedido igual que
    POST /pedidos/compra-directa (precio fijo, nace en COTIZADO, reutiliza
    el checkout existente)."""
    _requerir_email_verificado(cliente)
    drop = db.scalar(select(Drop).where(Drop.activo.is_(True)).with_for_update())
    if drop is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No hay un drop activo en este momento.")
    if drop.fecha_lanzamiento > datetime.now(timezone.utc):
        raise HTTPException(status.HTTP_409_CONFLICT, "Este drop todavía no se ha lanzado.")

    cantidad = payload.cantidad
    if drop.unidades_disponibles < cantidad:
        raise HTTPException(status.HTTP_409_CONFLICT, "No quedan unidades suficientes de este drop.")

    drop.unidades_disponibles -= cantidad
    drop.unidades_vendidas += cantidad
    db.add(drop)

    referencia = _generar_referencia_pedido()
    total = round(drop.precio * cantidad, 2)
    pedido = Pedido(
        referencia=referencia,
        cliente_id=cliente.id,
        producto_slug=f"drop-{drop.id}",
        producto_nombre=drop.titulo,
        cantidad=cantidad,
        estado=EstadoPedido.COTIZADO,
        origen=OrigenPedido.TIENDA,
        total=total,
    )
    db.add(pedido)
    db.flush()
    db.add(
        EventoHistorialPedido(
            pedido_id=pedido.id,
            estado=EstadoPedido.SOLICITADO,
            nota=f"Compra del drop «{drop.titulo}».",
        )
    )
    db.add(
        EventoHistorialPedido(
            pedido_id=pedido.id,
            estado=EstadoPedido.COTIZADO,
            nota=f"Precio fijo del drop: ${total:,.0f}".replace(",", "."),
        )
    )
    db.commit()
    return _pedido_response(db, pedido.id)


@router_admin.get("", response_model=list[DropResponse], dependencies=[Depends(require_roles(*ROLES_DROPS))])
def listar(db: Session = Depends(get_db)) -> list[DropResponse]:
    drops = db.scalars(select(Drop).order_by(Drop.creado_en.desc())).all()
    return [DropResponse.from_model(d) for d in drops]


@router_admin.post(
    "", response_model=DropResponse, status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(*ROLES_DROPS))],
)
def crear(payload: CrearDropRequest, db: Session = Depends(get_db)) -> DropResponse:
    drop = Drop(
        titulo=payload.titulo,
        descripcion=payload.descripcion,
        foto_url=payload.fotoUrl,
        precio=payload.precio,
        unidades_disponibles=payload.unidadesDisponibles,
        fecha_lanzamiento=payload.fechaLanzamiento,
        activo=payload.activo,
        producto_tienda_id=payload.productoTiendaId,
    )
    db.add(drop)
    db.flush()
    if drop.activo:
        _desactivar_otros(db, drop.id)
    db.commit()
    db.refresh(drop)
    return DropResponse.from_model(drop)


@router_admin.put(
    "/{drop_id}", response_model=DropResponse, dependencies=[Depends(require_roles(*ROLES_DROPS))]
)
def actualizar(drop_id: str, payload: ActualizarDropRequest, db: Session = Depends(get_db)) -> DropResponse:
    drop = _obtener_o_404(db, drop_id)
    datos = payload.model_dump(exclude_unset=True)
    for campo, valor in datos.items():
        setattr(drop, COLUMNAS_ACTUALIZAR[campo], valor)
    if datos.get("activo"):
        _desactivar_otros(db, drop.id)
    db.commit()
    db.refresh(drop)
    return DropResponse.from_model(drop)


@router_admin.delete(
    "/{drop_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(require_roles(*ROLES_DROPS))]
)
def eliminar(drop_id: str, db: Session = Depends(get_db)) -> None:
    drop = _obtener_o_404(db, drop_id)
    db.delete(drop)
    db.commit()
