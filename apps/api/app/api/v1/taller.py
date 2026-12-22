import uuid
from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.db.base import get_db
from app.models.produccion import ItemInventario, MaterialImpresion, OrdenTaller
from app.models.rbac import RoleName
from app.schemas.produccion import (
    ActualizarOrdenTallerRequest,
    AjustarStockInventarioRequest,
    ColorInventarioResponse,
    CrearItemInventarioRequest,
    CrearOrdenTallerRequest,
    ItemInventarioResponse,
    MoverOrdenColaRequest,
    OrdenTallerResponse,
)

router = APIRouter(prefix="/taller", tags=["taller"])
router_inventario = APIRouter(prefix="/inventario", tags=["inventario"])

ROLES_TALLER = (RoleName.SUPERADMIN, RoleName.PRODUCCION)
ROLES_INVENTARIO = (RoleName.SUPERADMIN, RoleName.PRODUCCION, RoleName.INVENTARIO)

# Cola por máquina: prioridad manual primero, luego fecha de entrega más
# próxima (sin fecha al final), luego antigüedad. Replica compararOrdenCola
# de apps/web/lib/estadosTaller.ts.
ESTADOS_ACTIVOS = ("EN_COLA", "IMPRIMIENDO")


def _clave_cola(orden: OrdenTaller) -> tuple:
    sin_prioridad = orden.prioridad is None
    fecha = orden.fecha_entrega_estimada
    sin_fecha = fecha is None
    return (
        sin_prioridad,
        orden.prioridad if orden.prioridad is not None else 0,
        sin_fecha,
        fecha or date.max,
        orden.created_at,
    )


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _obtener_o_404(db: Session, orden_id: str) -> OrdenTaller:
    try:
        id_valido = uuid.UUID(orden_id)
    except ValueError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Orden no encontrada.") from exc
    orden = db.get(OrdenTaller, id_valido)
    if orden is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Orden no encontrada.")
    return orden


@router.get(
    "", response_model=list[OrdenTallerResponse], dependencies=[Depends(require_roles(*ROLES_TALLER))]
)
def listar(db: Session = Depends(get_db)) -> list[OrdenTallerResponse]:
    ordenes = db.scalars(select(OrdenTaller).order_by(OrdenTaller.created_at.desc())).all()
    return [OrdenTallerResponse.from_model(o) for o in ordenes]


@router.get(
    "/pedido/{pedido_id}",
    response_model=OrdenTallerResponse | None,
    dependencies=[Depends(require_roles(*ROLES_TALLER))],
)
def obtener_de_pedido(pedido_id: str, db: Session = Depends(get_db)) -> OrdenTallerResponse | None:
    try:
        pid = uuid.UUID(pedido_id)
    except ValueError:
        return None
    orden = db.scalar(select(OrdenTaller).where(OrdenTaller.pedido_id == pid))
    return OrdenTallerResponse.from_model(orden) if orden else None


@router.get(
    "/cola/{impresora}",
    response_model=list[OrdenTallerResponse],
    dependencies=[Depends(require_roles(*ROLES_TALLER))],
)
def listar_cola(impresora: str, db: Session = Depends(get_db)) -> list[OrdenTallerResponse]:
    ordenes = db.scalars(
        select(OrdenTaller).where(OrdenTaller.impresora == impresora, OrdenTaller.estado.in_(ESTADOS_ACTIVOS))
    ).all()
    ordenes_ordenadas = sorted(ordenes, key=_clave_cola)
    return [OrdenTallerResponse.from_model(o) for o in ordenes_ordenadas]


@router.get(
    "/{orden_id}",
    response_model=OrdenTallerResponse,
    dependencies=[Depends(require_roles(*ROLES_TALLER))],
)
def obtener(orden_id: str, db: Session = Depends(get_db)) -> OrdenTallerResponse:
    return OrdenTallerResponse.from_model(_obtener_o_404(db, orden_id))


@router.post(
    "",
    response_model=OrdenTallerResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(*ROLES_TALLER))],
)
def crear(payload: CrearOrdenTallerRequest, db: Session = Depends(get_db)) -> OrdenTallerResponse:
    orden = OrdenTaller(
        pedido_id=uuid.UUID(payload.pedidoId) if payload.pedidoId else None,
        pedido_referencia=payload.pedidoReferencia,
        producto_nombre=payload.productoNombre,
        cantidad=payload.cantidad,
        estado="EN_COLA",
        fecha_entrega_estimada=date.fromisoformat(payload.fechaEntregaEstimada[:10])
        if payload.fechaEntregaEstimada
        else None,
        tiempo_estimado_horas=payload.tiempoEstimadoHoras,
        historial=[{"estado": "EN_COLA", "fecha": _now_iso()}],
    )
    db.add(orden)
    db.commit()
    db.refresh(orden)
    return OrdenTallerResponse.from_model(orden)


@router.patch(
    "/{orden_id}",
    response_model=OrdenTallerResponse,
    dependencies=[Depends(require_roles(*ROLES_TALLER))],
)
def actualizar(
    orden_id: str, payload: ActualizarOrdenTallerRequest, db: Session = Depends(get_db)
) -> OrdenTallerResponse:
    orden = _obtener_o_404(db, orden_id)

    if payload.impresora is not None:
        orden.impresora = payload.impresora
    if payload.materialUsado is not None:
        orden.material_usado = payload.materialUsado
    if payload.gramosUsados is not None:
        orden.gramos_usados = payload.gramosUsados
    if payload.fechaEntregaEstimada is not None:
        orden.fecha_entrega_estimada = date.fromisoformat(payload.fechaEntregaEstimada[:10])
    if payload.tiempoEstimadoHoras is not None:
        orden.tiempo_estimado_horas = payload.tiempoEstimadoHoras
    if payload.estado is not None and payload.estado != orden.estado:
        orden.estado = payload.estado
        if payload.estado == "IMPRIMIENDO" and orden.hora_inicio_impresion is None:
            orden.hora_inicio_impresion = datetime.now(timezone.utc)
        orden.historial = [
            *orden.historial,
            {"estado": payload.estado, "fecha": _now_iso(), "nota": payload.nota or None},
        ]

    db.commit()
    db.refresh(orden)
    return OrdenTallerResponse.from_model(orden)


@router.patch(
    "/cola/{impresora}/{orden_id}",
    response_model=list[OrdenTallerResponse],
    dependencies=[Depends(require_roles(*ROLES_TALLER))],
)
def mover_en_cola(
    impresora: str, orden_id: str, payload: MoverOrdenColaRequest, db: Session = Depends(get_db)
) -> list[OrdenTallerResponse]:
    ordenes = db.scalars(
        select(OrdenTaller).where(OrdenTaller.impresora == impresora, OrdenTaller.estado.in_(ESTADOS_ACTIVOS))
    ).all()
    cola = sorted(ordenes, key=_clave_cola)

    idx = next((i for i, o in enumerate(cola) if str(o.id) == orden_id), None)
    if idx is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Orden no encontrada en esta cola.")
    destino = idx - 1 if payload.direccion == "arriba" else idx + 1
    if destino < 0 or destino >= len(cola):
        return [OrdenTallerResponse.from_model(o) for o in cola]

    cola[idx], cola[destino] = cola[destino], cola[idx]
    for i, orden in enumerate(cola):
        orden.prioridad = i
    db.commit()
    return [OrdenTallerResponse.from_model(o) for o in cola]


# --- Inventario de filamentos ---


@router_inventario.get(
    "", response_model=list[ItemInventarioResponse], dependencies=[Depends(require_roles(*ROLES_INVENTARIO))]
)
def listar_inventario(db: Session = Depends(get_db)) -> list[ItemInventarioResponse]:
    items = db.scalars(select(ItemInventario).order_by(ItemInventario.nombre)).all()
    return [ItemInventarioResponse.from_model(i) for i in items]


@router_inventario.get(
    "/colores-disponibles",
    response_model=list[ColorInventarioResponse],
)
def listar_colores_disponibles(
    material: MaterialImpresion | None = None, db: Session = Depends(get_db)
) -> list[ColorInventarioResponse]:
    """Colores con stock disponible para elegir al cotizar. Sin autenticación: solo expone color/material."""
    consulta = select(ItemInventario).where(ItemInventario.cantidad_gramos > 0)
    if material is not None:
        consulta = consulta.where(ItemInventario.material == material)
    items = db.scalars(consulta.order_by(ItemInventario.nombre)).all()
    vistos: set[tuple[str, str]] = set()
    colores: list[ColorInventarioResponse] = []
    for item in items:
        clave = (item.color_hex.lower(), item.material.value)
        if clave in vistos:
            continue
        vistos.add(clave)
        colores.append(ColorInventarioResponse.from_model(item))
    return colores


@router_inventario.get(
    "/{item_id}",
    response_model=ItemInventarioResponse,
    dependencies=[Depends(require_roles(*ROLES_INVENTARIO))],
)
def obtener_item(item_id: str, db: Session = Depends(get_db)) -> ItemInventarioResponse:
    try:
        id_valido = uuid.UUID(item_id)
    except ValueError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Item no encontrado.") from exc
    item = db.get(ItemInventario, id_valido)
    if item is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Item no encontrado.")
    return ItemInventarioResponse.from_model(item)


@router_inventario.post(
    "",
    response_model=ItemInventarioResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(*ROLES_INVENTARIO))],
)
def crear_item(payload: CrearItemInventarioRequest, db: Session = Depends(get_db)) -> ItemInventarioResponse:
    item = ItemInventario(
        nombre=payload.nombre,
        color=payload.color,
        color_hex=payload.colorHex,
        marca=payload.marca,
        material=payload.material,
        cantidad_gramos=payload.cantidadGramos,
        stock_minimo_gramos=payload.stockMinimoGramos,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return ItemInventarioResponse.from_model(item)


@router_inventario.patch(
    "/{item_id}/ajustar-stock",
    response_model=ItemInventarioResponse,
    dependencies=[Depends(require_roles(*ROLES_INVENTARIO))],
)
def ajustar_stock(
    item_id: str, payload: AjustarStockInventarioRequest, db: Session = Depends(get_db)
) -> ItemInventarioResponse:
    try:
        id_valido = uuid.UUID(item_id)
    except ValueError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Item no encontrado.") from exc
    item = db.get(ItemInventario, id_valido)
    if item is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Item no encontrado.")
    item.cantidad_gramos = max(0, float(item.cantidad_gramos) + payload.deltaGramos)
    db.commit()
    db.refresh(item)
    return ItemInventarioResponse.from_model(item)
