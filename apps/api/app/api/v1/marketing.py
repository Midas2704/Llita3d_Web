import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.db.base import get_db
from app.models.marketing import Campana, MensajeBanner
from app.models.rbac import RoleName
from app.schemas.marketing import (
    ActualizarCampanaRequest,
    ActualizarMensajeBannerRequest,
    CampanaResponse,
    CrearCampanaRequest,
    CrearMensajeBannerRequest,
    MensajeBannerResponse,
    ReordenarMensajesBannerRequest,
)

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


def _obtener_mensaje_o_404(db: Session, mensaje_id: str) -> MensajeBanner:
    try:
        id_valido = uuid.UUID(mensaje_id)
    except ValueError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Mensaje no encontrado.") from exc
    mensaje = db.get(MensajeBanner, id_valido)
    if mensaje is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Mensaje no encontrado.")
    return mensaje


@router.get("/banner/publico", response_model=list[MensajeBannerResponse])
def listar_banner_publico(db: Session = Depends(get_db)) -> list[MensajeBannerResponse]:
    stmt = (
        select(MensajeBanner)
        .where(MensajeBanner.activo.is_(True))
        .order_by(MensajeBanner.orden, MensajeBanner.created_at)
    )
    mensajes = db.scalars(stmt).all()
    return [MensajeBannerResponse.from_model(m) for m in mensajes]


@router.get(
    "/banner",
    response_model=list[MensajeBannerResponse],
    dependencies=[Depends(require_roles(*ROLES_MARKETING))],
)
def listar_banner(db: Session = Depends(get_db)) -> list[MensajeBannerResponse]:
    stmt = select(MensajeBanner).order_by(MensajeBanner.orden, MensajeBanner.created_at)
    mensajes = db.scalars(stmt).all()
    return [MensajeBannerResponse.from_model(m) for m in mensajes]


@router.post(
    "/banner",
    response_model=MensajeBannerResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(*ROLES_MARKETING))],
)
def crear_mensaje_banner(
    payload: CrearMensajeBannerRequest, db: Session = Depends(get_db)
) -> MensajeBannerResponse:
    stmt_max_orden = select(MensajeBanner.orden).order_by(MensajeBanner.orden.desc()).limit(1)
    maximo_orden = db.scalar(stmt_max_orden)
    mensaje = MensajeBanner(
        texto=payload.texto,
        icono=payload.icono,
        activo=False,
        orden=(maximo_orden or 0) + 1,
    )
    db.add(mensaje)
    db.commit()
    db.refresh(mensaje)
    return MensajeBannerResponse.from_model(mensaje)


@router.patch(
    "/banner/orden",
    response_model=list[MensajeBannerResponse],
    dependencies=[Depends(require_roles(*ROLES_MARKETING))],
)
def reordenar_banner(
    payload: ReordenarMensajesBannerRequest, db: Session = Depends(get_db)
) -> list[MensajeBannerResponse]:
    for item in payload.items:
        mensaje = _obtener_mensaje_o_404(db, item.id)
        mensaje.orden = item.orden
    db.commit()
    stmt = select(MensajeBanner).order_by(MensajeBanner.orden, MensajeBanner.created_at)
    mensajes = db.scalars(stmt).all()
    return [MensajeBannerResponse.from_model(m) for m in mensajes]


@router.patch(
    "/banner/{mensaje_id}",
    response_model=MensajeBannerResponse,
    dependencies=[Depends(require_roles(*ROLES_MARKETING))],
)
def actualizar_mensaje_banner(
    mensaje_id: str, payload: ActualizarMensajeBannerRequest, db: Session = Depends(get_db)
) -> MensajeBannerResponse:
    mensaje = _obtener_mensaje_o_404(db, mensaje_id)
    datos = payload.model_dump(exclude_unset=True)
    for campo, valor in datos.items():
        setattr(mensaje, campo, valor)
    db.commit()
    db.refresh(mensaje)
    return MensajeBannerResponse.from_model(mensaje)


@router.delete(
    "/banner/{mensaje_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_roles(*ROLES_MARKETING))],
)
def eliminar_mensaje_banner(mensaje_id: str, db: Session = Depends(get_db)) -> None:
    mensaje = _obtener_mensaje_o_404(db, mensaje_id)
    db.delete(mensaje)
    db.commit()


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
