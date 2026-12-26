import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.config import settings
from app.db.base import get_db
from app.models.eventos import Evento
from app.models.rbac import RoleName
from app.schemas.eventos import (
    ActualizarCaptionGaleriaRequest,
    ActualizarEventoRequest,
    CrearEventoRequest,
    EventoResponse,
    ReordenarEventosRequest,
)

router = APIRouter(prefix="/eventos", tags=["eventos"])

ROLES_EVENTOS = (RoleName.SUPERADMIN, RoleName.MARKETING)

EXTENSIONES_PERMITIDAS = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}
TAMANO_MAXIMO_BYTES = 8 * 1024 * 1024


def _directorio_imagenes() -> Path:
    directorio = Path(settings.upload_dir) / "eventos"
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
    return f"/uploads/eventos/{nombre}"


def _obtener_o_404(db: Session, evento_id: str) -> Evento:
    try:
        id_valido = uuid.UUID(evento_id)
    except ValueError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Evento no encontrado") from exc
    evento = db.get(Evento, id_valido)
    if evento is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Evento no encontrado")
    return evento


def _orden_publico():
    # Próximos primero (por fecha más cercana), luego pasados (más reciente primero).
    from sqlalchemy import case

    return (
        case((Evento.tipo == "PROXIMO", 0), else_=1),
        case((Evento.tipo == "PROXIMO", Evento.fecha_inicio), else_=None).asc(),
        Evento.fecha_inicio.desc(),
    )


@router.get("/publicos", response_model=list[EventoResponse])
def listar_publicos(db: Session = Depends(get_db)) -> list[EventoResponse]:
    stmt = select(Evento).where(Evento.visible.is_(True)).order_by(*_orden_publico())
    eventos = db.scalars(stmt).all()
    return [EventoResponse.from_model(e) for e in eventos]


@router.get("/publicos/{evento_id}", response_model=EventoResponse)
def obtener_publico(evento_id: str, db: Session = Depends(get_db)) -> EventoResponse:
    evento = _obtener_o_404(db, evento_id)
    if not evento.visible:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Evento no encontrado")
    return EventoResponse.from_model(evento)


@router.get(
    "/admin",
    response_model=list[EventoResponse],
    dependencies=[Depends(require_roles(*ROLES_EVENTOS))],
)
def listar_admin(db: Session = Depends(get_db)) -> list[EventoResponse]:
    stmt = select(Evento).order_by(Evento.orden, Evento.fecha_inicio.desc())
    eventos = db.scalars(stmt).all()
    return [EventoResponse.from_model(e) for e in eventos]


@router.post(
    "/admin",
    response_model=EventoResponse,
    status_code=201,
    dependencies=[Depends(require_roles(*ROLES_EVENTOS))],
)
def crear(payload: CrearEventoRequest, db: Session = Depends(get_db)) -> EventoResponse:
    stmt_max_orden = select(Evento.orden).order_by(Evento.orden.desc()).limit(1)
    maximo_orden = db.scalar(stmt_max_orden)
    evento = Evento(
        titulo=payload.titulo,
        descripcion=payload.descripcion,
        tipo=payload.tipo,
        fecha_inicio=payload.fechaInicio,
        fecha_fin=payload.fechaFin,
        lugar=payload.lugar,
        video_url=payload.videoUrl,
        destacado=payload.destacado,
        visible=payload.visible,
        orden=(maximo_orden or 0) + 1,
    )
    db.add(evento)
    db.commit()
    db.refresh(evento)
    return EventoResponse.from_model(evento)


@router.get(
    "/admin/{evento_id}",
    response_model=EventoResponse,
    dependencies=[Depends(require_roles(*ROLES_EVENTOS))],
)
def obtener_admin(evento_id: str, db: Session = Depends(get_db)) -> EventoResponse:
    evento = _obtener_o_404(db, evento_id)
    return EventoResponse.from_model(evento)


@router.put(
    "/admin/{evento_id}",
    response_model=EventoResponse,
    dependencies=[Depends(require_roles(*ROLES_EVENTOS))],
)
def actualizar(
    evento_id: str, payload: ActualizarEventoRequest, db: Session = Depends(get_db)
) -> EventoResponse:
    evento = _obtener_o_404(db, evento_id)
    datos = payload.model_dump(exclude_unset=True)
    campo_por_clave = {
        "titulo": "titulo",
        "descripcion": "descripcion",
        "tipo": "tipo",
        "fechaInicio": "fecha_inicio",
        "fechaFin": "fecha_fin",
        "lugar": "lugar",
        "videoUrl": "video_url",
        "destacado": "destacado",
        "visible": "visible",
    }
    for clave, valor in datos.items():
        setattr(evento, campo_por_clave[clave], valor)
    db.commit()
    db.refresh(evento)
    return EventoResponse.from_model(evento)


@router.delete("/admin/{evento_id}", status_code=204, dependencies=[Depends(require_roles(*ROLES_EVENTOS))])
def eliminar(evento_id: str, db: Session = Depends(get_db)) -> None:
    evento = _obtener_o_404(db, evento_id)
    db.delete(evento)
    db.commit()


@router.patch(
    "/admin/orden",
    response_model=list[EventoResponse],
    dependencies=[Depends(require_roles(*ROLES_EVENTOS))],
)
def reordenar(payload: ReordenarEventosRequest, db: Session = Depends(get_db)) -> list[EventoResponse]:
    for item in payload.items:
        evento = _obtener_o_404(db, item.id)
        evento.orden = item.orden
    db.commit()
    stmt = select(Evento).order_by(Evento.orden, Evento.fecha_inicio.desc())
    eventos = db.scalars(stmt).all()
    return [EventoResponse.from_model(e) for e in eventos]


@router.post(
    "/admin/{evento_id}/foto-portada",
    response_model=EventoResponse,
    dependencies=[Depends(require_roles(*ROLES_EVENTOS))],
)
async def subir_foto_portada(
    evento_id: str, foto: UploadFile = File(...), db: Session = Depends(get_db)
) -> EventoResponse:
    evento = _obtener_o_404(db, evento_id)
    contenido = await foto.read()
    evento.foto_portada_url = _guardar_imagen(foto, contenido)
    db.commit()
    db.refresh(evento)
    return EventoResponse.from_model(evento)


@router.post(
    "/admin/{evento_id}/galeria",
    response_model=EventoResponse,
    dependencies=[Depends(require_roles(*ROLES_EVENTOS))],
)
async def agregar_foto_galeria(
    evento_id: str, foto: UploadFile = File(...), db: Session = Depends(get_db)
) -> EventoResponse:
    evento = _obtener_o_404(db, evento_id)
    contenido = await foto.read()
    url = _guardar_imagen(foto, contenido)
    evento.galeria = [*(evento.galeria or []), {"url": url, "caption": ""}]
    db.commit()
    db.refresh(evento)
    return EventoResponse.from_model(evento)


@router.patch(
    "/admin/{evento_id}/galeria/{foto_index}",
    response_model=EventoResponse,
    dependencies=[Depends(require_roles(*ROLES_EVENTOS))],
)
def actualizar_caption_galeria(
    evento_id: str,
    foto_index: int,
    payload: ActualizarCaptionGaleriaRequest,
    db: Session = Depends(get_db),
) -> EventoResponse:
    evento = _obtener_o_404(db, evento_id)
    galeria = list(evento.galeria or [])
    if foto_index < 0 or foto_index >= len(galeria):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Foto no encontrada")
    galeria[foto_index] = {**galeria[foto_index], "caption": payload.caption}
    evento.galeria = galeria
    db.commit()
    db.refresh(evento)
    return EventoResponse.from_model(evento)


@router.delete(
    "/admin/{evento_id}/galeria/{foto_index}",
    response_model=EventoResponse,
    dependencies=[Depends(require_roles(*ROLES_EVENTOS))],
)
def eliminar_foto_galeria(evento_id: str, foto_index: int, db: Session = Depends(get_db)) -> EventoResponse:
    evento = _obtener_o_404(db, evento_id)
    galeria = list(evento.galeria or [])
    if foto_index < 0 or foto_index >= len(galeria):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Foto no encontrada")
    galeria.pop(foto_index)
    evento.galeria = galeria
    db.commit()
    db.refresh(evento)
    return EventoResponse.from_model(evento)
