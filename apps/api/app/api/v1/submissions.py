import random
from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.db.base import get_db
from app.models.comercial import Submission, TipoSubmission
from app.models.rbac import RoleName
from app.schemas.comercial import CrearSubmissionRequest, SubmissionResponse

router = APIRouter(prefix="/submissions", tags=["submissions"])

ROLES_LECTURA = (RoleName.SUPERADMIN, RoleName.COMERCIAL, RoleName.ATENCION_CLIENTE, RoleName.CRM)


def _generar_referencia(prefijo: str) -> str:
    yyyymmdd = datetime.now(timezone.utc).strftime("%Y%m%d")
    aleatorio = "".join(random.choices("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", k=5))
    return f"{prefijo}-{yyyymmdd}-{aleatorio}"


def _crear(db: Session, tipo: TipoSubmission, prefijo: str, datos: dict) -> SubmissionResponse:
    submission = Submission(tipo=tipo, referencia=_generar_referencia(prefijo), datos=datos)
    db.add(submission)
    db.commit()
    db.refresh(submission)
    return SubmissionResponse(
        referencia=submission.referencia, tipo=submission.tipo, recibidoEn=submission.recibido_en
    )


@router.post("/cotizacion", response_model=SubmissionResponse, status_code=201)
def crear_cotizacion(payload: CrearSubmissionRequest, db: Session = Depends(get_db)) -> SubmissionResponse:
    return _crear(db, TipoSubmission.SOLICITUD_COTIZACION, "SOL", payload.datos)


@router.post("/contacto", response_model=SubmissionResponse, status_code=201)
def crear_contacto(payload: CrearSubmissionRequest, db: Session = Depends(get_db)) -> SubmissionResponse:
    return _crear(db, TipoSubmission.CONTACTO, "CTC", payload.datos)


@router.get("", dependencies=[Depends(require_roles(*ROLES_LECTURA))])
def listar(tipo: TipoSubmission | None = None, db: Session = Depends(get_db)) -> list[dict]:
    stmt = select(Submission).order_by(Submission.recibido_en.desc())
    if tipo:
        stmt = stmt.where(Submission.tipo == tipo)
    submissions = db.scalars(stmt).all()
    return [
        {"referencia": s.referencia, "tipo": s.tipo.value, "recibidoEn": s.recibido_en.isoformat(), **s.datos}
        for s in submissions
    ]
