import random
import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.config import settings
from app.db.base import get_db
from app.models.comercial import Submission, TipoSubmission
from app.models.rbac import RoleName
from app.schemas.comercial import (
    CrearSubmissionRequest,
    MockupPublicoResponse,
    RechazarMockupRequest,
    SubmissionResponse,
)
from app.services.email import (
    enviar_confirmacion_solicitud,
    enviar_mockup_listo,
    notificar_equipo_nueva_solicitud,
    notificar_equipo_respuesta_mockup,
)

router = APIRouter(prefix="/submissions", tags=["submissions"])

ROLES_LECTURA = (RoleName.SUPERADMIN, RoleName.COMERCIAL, RoleName.ATENCION_CLIENTE, RoleName.CRM)

# Estados del mockup/preview de diseño que el staff sube para que el
# cliente lo apruebe antes de empezar producción. Se guardan dentro de
# `datos` (JSONB) en vez de una columna/tabla nueva, mismo patrón que
# analisisIA/imagenIA: no hace falta migración.
ESPERANDO_APROBACION_MOCKUP = "ESPERANDO_APROBACION_MOCKUP"
MOCKUP_APROBADO = "MOCKUP_APROBADO"
MOCKUP_RECHAZADO = "MOCKUP_RECHAZADO"

EXTENSIONES_PERMITIDAS = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}
TAMANO_MAXIMO_BYTES = 8 * 1024 * 1024


def _directorio_mockups() -> Path:
    directorio = Path(settings.upload_dir) / "mockups"
    directorio.mkdir(parents=True, exist_ok=True)
    return directorio


async def _guardar_mockup(archivo: UploadFile) -> str:
    extension = EXTENSIONES_PERMITIDAS.get(archivo.content_type or "")
    if extension is None:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "Formato de imagen no soportado (solo JPG, PNG o WEBP)."
        )
    contenido = await archivo.read()
    if len(contenido) > TAMANO_MAXIMO_BYTES:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "La imagen supera el tamaño máximo de 8 MB.")

    nombre = f"{uuid.uuid4()}{extension}"
    ruta = _directorio_mockups() / nombre
    ruta.write_bytes(contenido)
    return f"/uploads/mockups/{nombre}"


def _obtener_submission_o_404(db: Session, submission_id: str) -> Submission:
    try:
        id_valido = uuid.UUID(submission_id)
    except ValueError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Solicitud no encontrada") from exc
    submission = db.get(Submission, id_valido)
    if submission is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Solicitud no encontrada")
    return submission


def _obtener_por_referencia_o_404(db: Session, referencia: str) -> Submission:
    submission = db.scalar(select(Submission).where(Submission.referencia == referencia))
    if submission is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Solicitud no encontrada")
    return submission


def _generar_referencia(prefijo: str) -> str:
    yyyymmdd = datetime.now(timezone.utc).strftime("%Y%m%d")
    aleatorio = "".join(random.choices("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", k=5))
    return f"{prefijo}-{yyyymmdd}-{aleatorio}"


def _crear(db: Session, tipo: TipoSubmission, prefijo: str, datos: dict) -> SubmissionResponse:
    submission = Submission(tipo=tipo, referencia=_generar_referencia(prefijo), datos=datos)
    db.add(submission)
    db.commit()
    db.refresh(submission)

    nombre = str(datos.get("nombre") or "").strip()
    email = str(datos.get("email") or "").strip()
    telefono = str(datos.get("telefono") or "").strip()
    if email:
        enviar_confirmacion_solicitud(email, nombre, submission.referencia, tipo.value)
    notificar_equipo_nueva_solicitud(submission.referencia, tipo.value, nombre, email, telefono)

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
        {
            "id": str(s.id),
            "referencia": s.referencia,
            "tipo": s.tipo.value,
            "recibidoEn": s.recibido_en.isoformat(),
            **s.datos,
        }
        for s in submissions
    ]


@router.put("/{submission_id}/mockup", dependencies=[Depends(require_roles(*ROLES_LECTURA))])
async def subir_mockup(
    submission_id: str, imagen: UploadFile = File(...), db: Session = Depends(get_db)
) -> dict:
    """El staff sube un mockup/preview del diseño para que el cliente lo
    apruebe (o pida cambios) antes de que el pedido entre a producción.
    Vuelve a dejar el mockup en ESPERANDO_APROBACION_MOCKUP incluso si el
    cliente ya lo había rechazado, limpiando el comentario anterior."""
    submission = _obtener_submission_o_404(db, submission_id)
    mockup_url = await _guardar_mockup(imagen)

    datos = dict(submission.datos)
    datos["mockupUrl"] = mockup_url
    datos["mockupEstado"] = ESPERANDO_APROBACION_MOCKUP
    datos.pop("mockupComentario", None)
    submission.datos = datos
    db.commit()
    db.refresh(submission)

    nombre = str(submission.datos.get("nombre") or "").strip()
    email = str(submission.datos.get("email") or "").strip()
    if email:
        enviar_mockup_listo(email, nombre, submission.referencia)

    return {"id": str(submission.id), **submission.datos}


@router.get("/mockup/{referencia}", response_model=MockupPublicoResponse)
def obtener_mockup_publico(referencia: str, db: Session = Depends(get_db)) -> MockupPublicoResponse:
    submission = _obtener_por_referencia_o_404(db, referencia)
    mockup_url = submission.datos.get("mockupUrl")
    if not mockup_url:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Esta solicitud todavía no tiene un mockup.")
    return MockupPublicoResponse(
        referencia=submission.referencia,
        mockupUrl=mockup_url,
        mockupEstado=submission.datos.get("mockupEstado", ESPERANDO_APROBACION_MOCKUP),
        mockupComentario=submission.datos.get("mockupComentario"),
        productoNombre=submission.datos.get("producto"),
    )


@router.post("/mockup/{referencia}/aprobar", response_model=MockupPublicoResponse)
def aprobar_mockup(referencia: str, db: Session = Depends(get_db)) -> MockupPublicoResponse:
    submission = _obtener_por_referencia_o_404(db, referencia)
    if not submission.datos.get("mockupUrl"):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Esta solicitud todavía no tiene un mockup.")

    datos = dict(submission.datos)
    datos["mockupEstado"] = MOCKUP_APROBADO
    datos.pop("mockupComentario", None)
    submission.datos = datos
    db.commit()
    db.refresh(submission)

    notificar_equipo_respuesta_mockup(submission.referencia, aprobado=True, comentario=None)

    return MockupPublicoResponse(
        referencia=submission.referencia,
        mockupUrl=datos["mockupUrl"],
        mockupEstado=MOCKUP_APROBADO,
        mockupComentario=None,
        productoNombre=datos.get("producto"),
    )


@router.post("/mockup/{referencia}/rechazar", response_model=MockupPublicoResponse)
def rechazar_mockup(
    referencia: str, payload: RechazarMockupRequest, db: Session = Depends(get_db)
) -> MockupPublicoResponse:
    submission = _obtener_por_referencia_o_404(db, referencia)
    if not submission.datos.get("mockupUrl"):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Esta solicitud todavía no tiene un mockup.")

    datos = dict(submission.datos)
    datos["mockupEstado"] = MOCKUP_RECHAZADO
    datos["mockupComentario"] = payload.comentario
    submission.datos = datos
    db.commit()
    db.refresh(submission)

    notificar_equipo_respuesta_mockup(submission.referencia, aprobado=False, comentario=payload.comentario)

    return MockupPublicoResponse(
        referencia=submission.referencia,
        mockupUrl=datos["mockupUrl"],
        mockupEstado=MOCKUP_RECHAZADO,
        mockupComentario=payload.comentario,
        productoNombre=datos.get("producto"),
    )
