import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.config import settings
from app.db.base import get_db
from app.models.marketing import TrabajoPortafolio
from app.models.rbac import RoleName
from app.schemas.marketing import (
    ActualizarTrabajoPortafolioRequest,
    CaptionPortafolioResponse,
    ReordenarPortafolioRequest,
    TrabajoPortafolioResponse,
)
from app.services import openai_texto

router = APIRouter(prefix="/portafolio", tags=["portafolio"])

ROLES_PORTAFOLIO = (RoleName.SUPERADMIN, RoleName.COMERCIAL, RoleName.MARKETING)

EXTENSIONES_PERMITIDAS = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}
TAMANO_MAXIMO_BYTES = 8 * 1024 * 1024


def _directorio_imagenes() -> Path:
    directorio = Path(settings.upload_dir) / "portafolio"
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
    return f"/uploads/portafolio/{nombre}"


def _obtener_o_404(db: Session, trabajo_id: str) -> TrabajoPortafolio:
    try:
        id_valido = uuid.UUID(trabajo_id)
    except ValueError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Trabajo no encontrado") from exc
    trabajo = db.get(TrabajoPortafolio, id_valido)
    if trabajo is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Trabajo no encontrado")
    return trabajo


@router.get("/publico", response_model=list[TrabajoPortafolioResponse])
def listar_publico(
    categoria: str | None = None, db: Session = Depends(get_db)
) -> list[TrabajoPortafolioResponse]:
    stmt = select(TrabajoPortafolio).where(TrabajoPortafolio.visible.is_(True))
    if categoria:
        stmt = stmt.where(TrabajoPortafolio.categoria == categoria)
    stmt = stmt.order_by(TrabajoPortafolio.orden, TrabajoPortafolio.created_at.desc())
    trabajos = db.scalars(stmt).all()
    return [TrabajoPortafolioResponse.from_model(t) for t in trabajos]


@router.get(
    "",
    response_model=list[TrabajoPortafolioResponse],
    dependencies=[Depends(require_roles(*ROLES_PORTAFOLIO))],
)
def listar(db: Session = Depends(get_db)) -> list[TrabajoPortafolioResponse]:
    stmt = select(TrabajoPortafolio).order_by(TrabajoPortafolio.orden, TrabajoPortafolio.created_at.desc())
    trabajos = db.scalars(stmt).all()
    return [TrabajoPortafolioResponse.from_model(t) for t in trabajos]


@router.post(
    "",
    response_model=TrabajoPortafolioResponse,
    status_code=201,
    dependencies=[Depends(require_roles(*ROLES_PORTAFOLIO))],
)
async def crear(
    titulo: str = Form(..., min_length=2, max_length=200),
    descripcion: str = Form(default=""),
    categoria: str = Form(..., min_length=1, max_length=80),
    visible: bool = Form(default=True),
    imagen: UploadFile = File(...),
    db: Session = Depends(get_db),
) -> TrabajoPortafolioResponse:
    contenido = await imagen.read()
    imagen_url = _guardar_imagen(imagen, contenido)

    stmt_max_orden = select(TrabajoPortafolio.orden).order_by(TrabajoPortafolio.orden.desc()).limit(1)
    maximo_orden = db.scalar(stmt_max_orden)
    trabajo = TrabajoPortafolio(
        titulo=titulo,
        descripcion=descripcion,
        categoria=categoria,
        imagen_url=imagen_url,
        orden=(maximo_orden or 0) + 1,
        visible=visible,
    )
    db.add(trabajo)
    db.commit()
    db.refresh(trabajo)
    return TrabajoPortafolioResponse.from_model(trabajo)


@router.patch(
    "/orden",
    response_model=list[TrabajoPortafolioResponse],
    dependencies=[Depends(require_roles(*ROLES_PORTAFOLIO))],
)
def reordenar(
    payload: ReordenarPortafolioRequest, db: Session = Depends(get_db)
) -> list[TrabajoPortafolioResponse]:
    for item in payload.items:
        trabajo = _obtener_o_404(db, item.id)
        trabajo.orden = item.orden
    db.commit()
    stmt = select(TrabajoPortafolio).order_by(TrabajoPortafolio.orden, TrabajoPortafolio.created_at.desc())
    trabajos = db.scalars(stmt).all()
    return [TrabajoPortafolioResponse.from_model(t) for t in trabajos]


@router.patch(
    "/{trabajo_id}",
    response_model=TrabajoPortafolioResponse,
    dependencies=[Depends(require_roles(*ROLES_PORTAFOLIO))],
)
def actualizar(
    trabajo_id: str, payload: ActualizarTrabajoPortafolioRequest, db: Session = Depends(get_db)
) -> TrabajoPortafolioResponse:
    trabajo = _obtener_o_404(db, trabajo_id)
    datos = payload.model_dump(exclude_unset=True)
    for campo, valor in datos.items():
        setattr(trabajo, campo, valor)
    db.commit()
    db.refresh(trabajo)
    return TrabajoPortafolioResponse.from_model(trabajo)


@router.put(
    "/{trabajo_id}/imagen",
    response_model=TrabajoPortafolioResponse,
    dependencies=[Depends(require_roles(*ROLES_PORTAFOLIO))],
)
async def reemplazar_imagen(
    trabajo_id: str, imagen: UploadFile = File(...), db: Session = Depends(get_db)
) -> TrabajoPortafolioResponse:
    trabajo = _obtener_o_404(db, trabajo_id)
    contenido = await imagen.read()
    trabajo.imagen_url = _guardar_imagen(imagen, contenido)
    db.commit()
    db.refresh(trabajo)
    return TrabajoPortafolioResponse.from_model(trabajo)


@router.delete("/{trabajo_id}", status_code=204, dependencies=[Depends(require_roles(*ROLES_PORTAFOLIO))])
def eliminar(trabajo_id: str, db: Session = Depends(get_db)) -> None:
    trabajo = _obtener_o_404(db, trabajo_id)
    db.delete(trabajo)
    db.commit()


@router.post(
    "/{trabajo_id}/generar-caption",
    response_model=CaptionPortafolioResponse,
    dependencies=[Depends(require_roles(RoleName.SUPERADMIN, RoleName.MARKETING))],
)
def generar_caption(trabajo_id: str, db: Session = Depends(get_db)) -> CaptionPortafolioResponse:
    """Genera un caption listo para copiar en Instagram/TikTok/Facebook a
    partir del trabajo del portafolio. Con OPENAI_API_KEY configurada usa
    GPT; sin ella (o si falla) cae a un template predefinido. No publica
    nada directamente, solo entrega el texto."""
    trabajo = _obtener_o_404(db, trabajo_id)
    hashtags = openai_texto.generar_hashtags(trabajo.categoria)
    generado_con_ia = False
    if settings.openai_api_key:
        try:
            texto = openai_texto.generar_caption_portafolio(
                trabajo.titulo, trabajo.descripcion, trabajo.categoria
            )
            generado_con_ia = True
        except openai_texto.GeneracionTextoError:
            texto = openai_texto.generar_caption_template(
                trabajo.titulo, trabajo.descripcion, trabajo.categoria
            )
    else:
        texto = openai_texto.generar_caption_template(trabajo.titulo, trabajo.descripcion, trabajo.categoria)

    caption = f"{texto}\n\n{' '.join(hashtags)}"
    return CaptionPortafolioResponse(caption=caption, generadoConIA=generado_con_ia)
