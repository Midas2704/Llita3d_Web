import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.db.base import get_db
from app.models.marketing import Campana
from app.models.rbac import RoleName
from app.schemas.marketing import ActualizarCampanaRequest, CampanaResponse, CrearCampanaRequest

router = APIRouter(prefix="/marketing", tags=["marketing"])

ROLES_MARKETING = (RoleName.SUPERADMIN, RoleName.MARKETING)


def _obtener_o_404(db: Session, campana_id: str) -> Campana:
    try:
        id_valido = uuid.UUID(campana_id)
    except ValueError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Campaña no encontrada.") from exc
    campana = db.get(Campana, id_valido)
    if campana is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Campaña no encontrada.")
    return campana


@router.get(
    "/campanas",
    response_model=list[CampanaResponse],
    dependencies=[Depends(require_roles(*ROLES_MARKETING))],
)
def listar(db: Session = Depends(get_db)) -> list[CampanaResponse]:
    campanas = db.scalars(select(Campana).order_by(Campana.created_at.desc())).all()
    return [CampanaResponse.from_model(c) for c in campanas]


@router.get(
    "/campanas/{campana_id}",
    response_model=CampanaResponse,
    dependencies=[Depends(require_roles(*ROLES_MARKETING))],
)
def obtener(campana_id: str, db: Session = Depends(get_db)) -> CampanaResponse:
    return CampanaResponse.from_model(_obtener_o_404(db, campana_id))


@router.post(
    "/campanas",
    response_model=CampanaResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(*ROLES_MARKETING))],
)
def crear(payload: CrearCampanaRequest, db: Session = Depends(get_db)) -> CampanaResponse:
    fecha_fin = (
        datetime.fromisoformat(payload.fechaFin.replace("Z", "+00:00")) if payload.fechaFin else None
    )
    campana = Campana(
        nombre=payload.nombre,
        canal=payload.canal,
        estado="BORRADOR",
        fecha_inicio=datetime.fromisoformat(payload.fechaInicio.replace("Z", "+00:00")),
        fecha_fin=fecha_fin,
        clientes_alcanzados=0,
        conversiones=0,
        notas=payload.notas,
    )
    db.add(campana)
    db.commit()
    db.refresh(campana)
    return CampanaResponse.from_model(campana)


@router.patch(
    "/campanas/{campana_id}",
    response_model=CampanaResponse,
    dependencies=[Depends(require_roles(*ROLES_MARKETING))],
)
def actualizar(
    campana_id: str, payload: ActualizarCampanaRequest, db: Session = Depends(get_db)
) -> CampanaResponse:
    campana = _obtener_o_404(db, campana_id)
    datos = payload.model_dump(exclude_unset=True)
    columnas = {
        "estado": "estado",
        "clientesAlcanzados": "clientes_alcanzados",
        "conversiones": "conversiones",
        "notas": "notas",
    }
    for campo, valor in datos.items():
        setattr(campana, columnas[campo], valor)
    db.commit()
    db.refresh(campana)
    return CampanaResponse.from_model(campana)
