import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.config import settings
from app.db.base import get_db
from app.models.produccion import MovimientoStockFigura, StockFigura, TipoMovimientoStockFigura
from app.models.rbac import RoleName
from app.schemas.inventario_figuras import (
    ActualizarStockFiguraRequest,
    CrearStockFiguraRequest,
    MovimientoStockFiguraResponse,
    RegistrarMovimientoStockFiguraRequest,
    StockFiguraResponse,
)

router = APIRouter(prefix="/stock-figuras", tags=["stock-figuras"])

ROLES_STOCK_FIGURAS = (RoleName.SUPERADMIN, RoleName.PRODUCCION, RoleName.INVENTARIO)

UMBRAL_STOCK_BAJO_DEFAULT = 3

EXTENSIONES_PERMITIDAS = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}
TAMANO_MAXIMO_BYTES = 8 * 1024 * 1024


def _directorio_imagenes() -> Path:
    directorio = Path(settings.upload_dir) / "stock-figuras"
    directorio.mkdir(parents=True, exist_ok=True)
    return directorio


def _guardar_imagen(archivo: UploadFile, contenido: bytes) -> str:
    extension = EXTENSIONES_PERMITIDAS.get(archivo.content_type or "")
    if extension is None:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "Formato de imagen no soportado (solo JPG, PNG o WEBP)."
        )
    if len(contenido) > TAMANO_MAXIMO_BYTES:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "La imagen supera el tamaño máximo de 8 MB.")

    nombre = f"{uuid.uuid4()}{extension}"
    ruta = _directorio_imagenes() / nombre
    ruta.write_bytes(contenido)
    return f"/uploads/stock-figuras/{nombre}"


def _obtener_o_404(db: Session, figura_id: str) -> StockFigura:
    try:
        id_valido = uuid.UUID(figura_id)
    except ValueError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Figura no encontrada.") from exc
    figura = db.get(StockFigura, id_valido)
    if figura is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Figura no encontrada.")
    return figura


@router.get(
    "", response_model=list[StockFiguraResponse], dependencies=[Depends(require_roles(*ROLES_STOCK_FIGURAS))]
)
def listar(db: Session = Depends(get_db)) -> list[StockFiguraResponse]:
    figuras = db.scalars(select(StockFigura).order_by(StockFigura.nombre)).all()
    return [StockFiguraResponse.from_model(f) for f in figuras]


@router.get(
    "/alertas",
    response_model=list[StockFiguraResponse],
    dependencies=[Depends(require_roles(*ROLES_STOCK_FIGURAS))],
)
def alertas(
    umbral: int = Query(default=UMBRAL_STOCK_BAJO_DEFAULT, ge=0), db: Session = Depends(get_db)
) -> list[StockFiguraResponse]:
    figuras = db.scalars(
        select(StockFigura).where(StockFigura.activo.is_(True), StockFigura.cantidad_disponible < umbral)
    ).all()
    return [StockFiguraResponse.from_model(f) for f in figuras]


@router.get(
    "/{figura_id}",
    response_model=StockFiguraResponse,
    dependencies=[Depends(require_roles(*ROLES_STOCK_FIGURAS))],
)
def obtener(figura_id: str, db: Session = Depends(get_db)) -> StockFiguraResponse:
    return StockFiguraResponse.from_model(_obtener_o_404(db, figura_id))


@router.post(
    "",
    response_model=StockFiguraResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(*ROLES_STOCK_FIGURAS))],
)
def crear(payload: CrearStockFiguraRequest, db: Session = Depends(get_db)) -> StockFiguraResponse:
    figura = StockFigura(
        nombre=payload.nombre,
        descripcion=payload.descripcion,
        categoria=payload.categoria,
        material=payload.material,
        color=payload.color,
        cantidad_disponible=payload.cantidadDisponible,
        cantidad_en_proceso=payload.cantidadEnProceso,
        cantidad_danada=payload.cantidadDanada,
        costo_unitario=payload.costoUnitario,
        notas=payload.notas,
    )
    db.add(figura)
    db.commit()
    db.refresh(figura)
    return StockFiguraResponse.from_model(figura)


@router.put(
    "/{figura_id}",
    response_model=StockFiguraResponse,
    dependencies=[Depends(require_roles(*ROLES_STOCK_FIGURAS))],
)
def actualizar(
    figura_id: str, payload: ActualizarStockFiguraRequest, db: Session = Depends(get_db)
) -> StockFiguraResponse:
    figura = _obtener_o_404(db, figura_id)
    datos = payload.model_dump(exclude_unset=True)
    for campo, valor in datos.items():
        setattr(figura, campo, valor)
    db.commit()
    db.refresh(figura)
    return StockFiguraResponse.from_model(figura)


@router.delete(
    "/{figura_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_roles(*ROLES_STOCK_FIGURAS))],
)
def eliminar(figura_id: str, db: Session = Depends(get_db)) -> None:
    figura = _obtener_o_404(db, figura_id)
    db.delete(figura)
    db.commit()


@router.post(
    "/{figura_id}/movimiento",
    response_model=StockFiguraResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(*ROLES_STOCK_FIGURAS))],
)
def registrar_movimiento(
    figura_id: str, payload: RegistrarMovimientoStockFiguraRequest, db: Session = Depends(get_db)
) -> StockFiguraResponse:
    figura = _obtener_o_404(db, figura_id)

    if payload.tipo == TipoMovimientoStockFigura.ENTRADA:
        figura.cantidad_disponible += payload.cantidad
    elif payload.tipo == TipoMovimientoStockFigura.SALIDA:
        if payload.cantidad > figura.cantidad_disponible:
            raise HTTPException(status.HTTP_409_CONFLICT, "No hay suficiente stock disponible.")
        figura.cantidad_disponible -= payload.cantidad
    elif payload.tipo == TipoMovimientoStockFigura.DANO:
        if payload.cantidad > figura.cantidad_disponible:
            raise HTTPException(
                status.HTTP_409_CONFLICT, "No hay suficiente stock disponible para dar de baja."
            )
        figura.cantidad_disponible -= payload.cantidad
        figura.cantidad_danada += payload.cantidad
    else:  # AJUSTE: corrección directa de stock disponible (puede subir o bajar).
        figura.cantidad_disponible = payload.cantidad

    pedido_id = uuid.UUID(payload.pedidoId) if payload.pedidoId else None
    db.add(
        MovimientoStockFigura(
            figura_id=figura.id,
            tipo=payload.tipo,
            cantidad=payload.cantidad,
            motivo=payload.motivo,
            pedido_id=pedido_id,
        )
    )
    db.add(figura)
    db.commit()
    db.refresh(figura)
    return StockFiguraResponse.from_model(figura)


@router.get(
    "/{figura_id}/movimientos",
    response_model=list[MovimientoStockFiguraResponse],
    dependencies=[Depends(require_roles(*ROLES_STOCK_FIGURAS))],
)
def listar_movimientos(figura_id: str, db: Session = Depends(get_db)) -> list[MovimientoStockFiguraResponse]:
    figura = _obtener_o_404(db, figura_id)
    stmt = (
        select(MovimientoStockFigura)
        .where(MovimientoStockFigura.figura_id == figura.id)
        .order_by(MovimientoStockFigura.creado_en.desc())
    )
    movimientos = db.scalars(stmt).all()
    return [MovimientoStockFiguraResponse.from_model(m) for m in movimientos]


@router.post(
    "/{figura_id}/foto",
    response_model=StockFiguraResponse,
    dependencies=[Depends(require_roles(*ROLES_STOCK_FIGURAS))],
)
async def subir_foto(
    figura_id: str, foto: UploadFile = File(...), db: Session = Depends(get_db)
) -> StockFiguraResponse:
    figura = _obtener_o_404(db, figura_id)
    contenido = await foto.read()
    figura.foto_url = _guardar_imagen(foto, contenido)
    db.commit()
    db.refresh(figura)
    return StockFiguraResponse.from_model(figura)
