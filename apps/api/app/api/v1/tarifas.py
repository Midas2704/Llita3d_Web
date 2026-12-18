import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.db.base import get_db
from app.models.rbac import RoleName
from app.models.tarifas import TarifaBase
from app.schemas.tarifas import (
    ActualizarTarifaBaseRequest,
    CrearTarifaBaseRequest,
    ReordenarTarifasRequest,
    TarifaBaseResponse,
)

router = APIRouter(prefix="/tarifas", tags=["tarifas"])

ROLES_LECTURA = (RoleName.SUPERADMIN, RoleName.COMERCIAL, RoleName.CRM)
ROLES_ESCRITURA = (RoleName.SUPERADMIN, RoleName.COMERCIAL)


def _obtener_o_404(db: Session, tarifa_id: str) -> TarifaBase:
    try:
        id_valido = uuid.UUID(tarifa_id)
    except ValueError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Tarifa no encontrada") from exc
    tarifa = db.get(TarifaBase, id_valido)
    if tarifa is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Tarifa no encontrada")
    return tarifa


@router.get("/publicas", response_model=list[TarifaBaseResponse])
def listar_publicas(categoria: str | None = None, db: Session = Depends(get_db)) -> list[TarifaBaseResponse]:
    stmt = select(TarifaBase).where(TarifaBase.activa.is_(True))
    if categoria:
        stmt = stmt.where(TarifaBase.categoria == categoria)
    stmt = stmt.order_by(TarifaBase.categoria, TarifaBase.orden)
    tarifas = db.scalars(stmt).all()
    return [TarifaBaseResponse.from_model(t) for t in tarifas]


@router.get(
    "", response_model=list[TarifaBaseResponse], dependencies=[Depends(require_roles(*ROLES_LECTURA))]
)
def listar(categoria: str | None = None, db: Session = Depends(get_db)) -> list[TarifaBaseResponse]:
    stmt = select(TarifaBase)
    if categoria:
        stmt = stmt.where(TarifaBase.categoria == categoria)
    stmt = stmt.order_by(TarifaBase.categoria, TarifaBase.orden)
    tarifas = db.scalars(stmt).all()
    return [TarifaBaseResponse.from_model(t) for t in tarifas]


@router.post(
    "",
    response_model=TarifaBaseResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(*ROLES_ESCRITURA))],
)
def crear(payload: CrearTarifaBaseRequest, db: Session = Depends(get_db)) -> TarifaBaseResponse:
    stmt_max_orden = select(TarifaBase.orden).order_by(TarifaBase.orden.desc()).limit(1)
    maximo_orden = db.scalar(stmt_max_orden)
    tarifa = TarifaBase(
        categoria=payload.categoria,
        descripcion=payload.descripcion,
        precio_min=payload.precioMin,
        precio_max=payload.precioMax,
        cantidad_min=payload.cantidadMin,
        cantidad_max=payload.cantidadMax,
        unidad=payload.unidad,
        condicion=payload.condicion,
        activa=payload.activa,
        orden=(maximo_orden or 0) + 1,
    )
    db.add(tarifa)
    db.commit()
    db.refresh(tarifa)
    return TarifaBaseResponse.from_model(tarifa)


@router.patch(
    "/orden",
    response_model=list[TarifaBaseResponse],
    dependencies=[Depends(require_roles(*ROLES_ESCRITURA))],
)
def reordenar(payload: ReordenarTarifasRequest, db: Session = Depends(get_db)) -> list[TarifaBaseResponse]:
    for item in payload.items:
        tarifa = _obtener_o_404(db, item.id)
        tarifa.orden = item.orden
    db.commit()
    stmt = select(TarifaBase).order_by(TarifaBase.categoria, TarifaBase.orden)
    tarifas = db.scalars(stmt).all()
    return [TarifaBaseResponse.from_model(t) for t in tarifas]


@router.put(
    "/{tarifa_id}",
    response_model=TarifaBaseResponse,
    dependencies=[Depends(require_roles(*ROLES_ESCRITURA))],
)
def actualizar(
    tarifa_id: str, payload: ActualizarTarifaBaseRequest, db: Session = Depends(get_db)
) -> TarifaBaseResponse:
    tarifa = _obtener_o_404(db, tarifa_id)
    datos = payload.model_dump(exclude_unset=True)

    precio_min = datos.get("precioMin", float(tarifa.precio_min))
    precio_max = datos.get("precioMax", float(tarifa.precio_max))
    if precio_max < precio_min:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY, "precioMax no puede ser menor que precioMin"
        )

    cantidad_min = datos.get("cantidadMin", tarifa.cantidad_min)
    cantidad_max = datos.get("cantidadMax", tarifa.cantidad_max)
    if cantidad_min is not None and cantidad_max is not None and cantidad_max < cantidad_min:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY, "cantidadMax no puede ser menor que cantidadMin"
        )

    campo_a_atributo = {
        "categoria": "categoria",
        "descripcion": "descripcion",
        "precioMin": "precio_min",
        "precioMax": "precio_max",
        "cantidadMin": "cantidad_min",
        "cantidadMax": "cantidad_max",
        "unidad": "unidad",
        "condicion": "condicion",
        "activa": "activa",
    }
    for campo, valor in datos.items():
        setattr(tarifa, campo_a_atributo[campo], valor)

    db.commit()
    db.refresh(tarifa)
    return TarifaBaseResponse.from_model(tarifa)


@router.delete(
    "/{tarifa_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_roles(*ROLES_ESCRITURA))],
)
def eliminar(tarifa_id: str, db: Session = Depends(get_db)) -> None:
    tarifa = _obtener_o_404(db, tarifa_id)
    db.delete(tarifa)
    db.commit()
