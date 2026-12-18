import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.db.base import get_db
from app.models.crm import NotaInterna, Oportunidad
from app.models.rbac import RoleName
from app.schemas.crm import (
    CrearNotaInternaRequest,
    CrearOportunidadRequest,
    MoverEtapaOportunidadRequest,
    NotaInternaResponse,
    OportunidadResponse,
)

router = APIRouter(prefix="/crm", tags=["crm"])

ROLES_CRM = (RoleName.SUPERADMIN, RoleName.COMERCIAL, RoleName.CRM)


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


@router.get(
    "/oportunidades",
    response_model=list[OportunidadResponse],
    dependencies=[Depends(require_roles(*ROLES_CRM))],
)
def listar_oportunidades(
    cliente_email: str | None = None, db: Session = Depends(get_db)
) -> list[OportunidadResponse]:
    stmt = select(Oportunidad)
    if cliente_email:
        stmt = stmt.where(Oportunidad.cliente_email.ilike(cliente_email))
    oportunidades = db.scalars(stmt.order_by(Oportunidad.created_at.desc())).all()
    return [OportunidadResponse.from_model(o) for o in oportunidades]


def _obtener_oportunidad_o_404(db: Session, oportunidad_id: str) -> Oportunidad:
    try:
        id_valido = uuid.UUID(oportunidad_id)
    except ValueError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Oportunidad no encontrada.") from exc
    oportunidad = db.get(Oportunidad, id_valido)
    if oportunidad is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Oportunidad no encontrada.")
    return oportunidad


@router.get(
    "/oportunidades/{oportunidad_id}",
    response_model=OportunidadResponse,
    dependencies=[Depends(require_roles(*ROLES_CRM))],
)
def obtener_oportunidad(oportunidad_id: str, db: Session = Depends(get_db)) -> OportunidadResponse:
    return OportunidadResponse.from_model(_obtener_oportunidad_o_404(db, oportunidad_id))


@router.post(
    "/oportunidades",
    response_model=OportunidadResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(*ROLES_CRM))],
)
def crear_oportunidad(payload: CrearOportunidadRequest, db: Session = Depends(get_db)) -> OportunidadResponse:
    ahora = _now_iso()
    oportunidad = Oportunidad(
        titulo=payload.titulo,
        cliente_nombre=payload.clienteNombre,
        cliente_email=payload.clienteEmail,
        cliente_telefono=payload.clienteTelefono,
        valor_estimado=payload.valorEstimado,
        origen="MANUAL",
        etapa="NUEVO",
        historial=[{"etapa": "NUEVO", "fecha": ahora}],
    )
    db.add(oportunidad)
    db.commit()
    db.refresh(oportunidad)
    return OportunidadResponse.from_model(oportunidad)


@router.patch(
    "/oportunidades/{oportunidad_id}",
    response_model=OportunidadResponse,
    dependencies=[Depends(require_roles(*ROLES_CRM))],
)
def mover_etapa_oportunidad(
    oportunidad_id: str, payload: MoverEtapaOportunidadRequest, db: Session = Depends(get_db)
) -> OportunidadResponse:
    oportunidad = _obtener_oportunidad_o_404(db, oportunidad_id)
    oportunidad.etapa = payload.etapa
    if payload.valorEstimado is not None:
        oportunidad.valor_estimado = payload.valorEstimado
    oportunidad.historial = [
        *oportunidad.historial,
        {"etapa": payload.etapa, "fecha": _now_iso(), "nota": payload.nota or None},
    ]
    db.commit()
    db.refresh(oportunidad)
    return OportunidadResponse.from_model(oportunidad)


# --- Notas internas sobre clientes ---


@router.get(
    "/notas",
    response_model=list[NotaInternaResponse],
    dependencies=[Depends(require_roles(*ROLES_CRM))],
)
def listar_notas(cliente_id: str | None = None, db: Session = Depends(get_db)) -> list[NotaInternaResponse]:
    stmt = select(NotaInterna)
    if cliente_id:
        try:
            stmt = stmt.where(NotaInterna.cliente_id == uuid.UUID(cliente_id))
        except ValueError:
            return []
    notas = db.scalars(stmt.order_by(NotaInterna.created_at.desc())).all()
    return [NotaInternaResponse.from_model(n) for n in notas]


@router.post(
    "/notas",
    response_model=NotaInternaResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(*ROLES_CRM))],
)
def crear_nota(payload: CrearNotaInternaRequest, db: Session = Depends(get_db)) -> NotaInternaResponse:
    try:
        cliente_id = uuid.UUID(payload.clienteId)
    except ValueError as exc:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Cliente inválido.") from exc
    nota = NotaInterna(cliente_id=cliente_id, autor=payload.autor, texto=payload.texto)
    db.add(nota)
    db.commit()
    db.refresh(nota)
    return NotaInternaResponse.from_model(nota)
