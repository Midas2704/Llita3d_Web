import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.config import settings
from app.db.base import get_db
from app.models.marketing import Campana, MensajeBanner, PostRRSS
from app.models.rbac import RoleName
from app.schemas.marketing import (
    ActualizarCampanaRequest,
    ActualizarMensajeBannerRequest,
    ActualizarPostRRSSRequest,
    CampanaResponse,
    CrearCampanaRequest,
    CrearMensajeBannerRequest,
    CrearPostRRSSRequest,
    MensajeBannerResponse,
    PostRRSSResponse,
    ReordenarMensajesBannerRequest,
)
from app.services import email

router = APIRouter(prefix="/marketing", tags=["marketing"])

ROLES_MARKETING = (RoleName.SUPERADMIN, RoleName.MARKETING)

EXTENSIONES_PERMITIDAS_FOTO = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}
TAMANO_MAXIMO_FOTO_BYTES = 8 * 1024 * 1024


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


def _obtener_post_rrss_o_404(db: Session, post_id: str) -> PostRRSS:
    try:
        id_valido = uuid.UUID(post_id)
    except ValueError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Post no encontrado.") from exc
    post = db.get(PostRRSS, id_valido)
    if post is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Post no encontrado.")
    return post


def _directorio_fotos_rrss() -> Path:
    directorio = Path(settings.upload_dir) / "posts-rrss"
    directorio.mkdir(parents=True, exist_ok=True)
    return directorio


@router.post(
    "/posts-rrss/subir-foto",
    dependencies=[Depends(require_roles(*ROLES_MARKETING))],
)
async def subir_foto_post_rrss(imagen: UploadFile = File(...)) -> dict:
    extension = EXTENSIONES_PERMITIDAS_FOTO.get(imagen.content_type or "")
    if extension is None:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "Formato de imagen no soportado (solo JPG, PNG o WEBP)."
        )
    contenido = await imagen.read()
    if len(contenido) > TAMANO_MAXIMO_FOTO_BYTES:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "La imagen supera el tamaño máximo de 8 MB.")
    nombre = f"{uuid.uuid4()}{extension}"
    (_directorio_fotos_rrss() / nombre).write_bytes(contenido)
    return {"fotoUrl": f"/uploads/posts-rrss/{nombre}"}


@router.get(
    "/posts-rrss",
    response_model=list[PostRRSSResponse],
    dependencies=[Depends(require_roles(*ROLES_MARKETING))],
)
def listar_posts_rrss(db: Session = Depends(get_db)) -> list[PostRRSSResponse]:
    stmt = select(PostRRSS).order_by(PostRRSS.fecha_programada)
    posts = db.scalars(stmt).all()
    return [PostRRSSResponse.from_model(p) for p in posts]


@router.get(
    "/posts-rrss/pendientes-hoy",
    response_model=list[PostRRSSResponse],
    dependencies=[Depends(require_roles(*ROLES_MARKETING))],
)
def listar_posts_rrss_pendientes_hoy(db: Session = Depends(get_db)) -> list[PostRRSSResponse]:
    hoy = datetime.now(timezone.utc).date()
    inicio = datetime(hoy.year, hoy.month, hoy.day, tzinfo=timezone.utc)
    fin = inicio + timedelta(days=1)
    stmt = (
        select(PostRRSS)
        .where(
            PostRRSS.fecha_programada >= inicio,
            PostRRSS.fecha_programada < fin,
            PostRRSS.estado.in_(["BORRADOR", "PROGRAMADO"]),
        )
        .order_by(PostRRSS.fecha_programada)
    )
    posts = db.scalars(stmt).all()
    return [PostRRSSResponse.from_model(p) for p in posts]


@router.post(
    "/posts-rrss",
    response_model=PostRRSSResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(*ROLES_MARKETING))],
)
def crear_post_rrss(payload: CrearPostRRSSRequest, db: Session = Depends(get_db)) -> PostRRSSResponse:
    post = PostRRSS(
        fecha_programada=payload.fechaProgramada,
        red_social=payload.redSocial,
        texto=payload.texto,
        foto_url=payload.fotoUrl,
        estado=payload.estado,
    )
    db.add(post)
    db.commit()
    db.refresh(post)
    return PostRRSSResponse.from_model(post)


@router.patch(
    "/posts-rrss/{post_id}",
    response_model=PostRRSSResponse,
    dependencies=[Depends(require_roles(*ROLES_MARKETING))],
)
def actualizar_post_rrss(
    post_id: str, payload: ActualizarPostRRSSRequest, db: Session = Depends(get_db)
) -> PostRRSSResponse:
    post = _obtener_post_rrss_o_404(db, post_id)
    columnas = {
        "fechaProgramada": "fecha_programada",
        "redSocial": "red_social",
        "texto": "texto",
        "fotoUrl": "foto_url",
        "estado": "estado",
    }
    for campo, valor in payload.model_dump(exclude_unset=True).items():
        setattr(post, columnas[campo], valor)
    db.commit()
    db.refresh(post)
    return PostRRSSResponse.from_model(post)


@router.delete(
    "/posts-rrss/{post_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_roles(*ROLES_MARKETING))],
)
def eliminar_post_rrss(post_id: str, db: Session = Depends(get_db)) -> None:
    post = _obtener_post_rrss_o_404(db, post_id)
    db.delete(post)
    db.commit()


@router.post(
    "/posts-rrss/{post_id}/enviar-recordatorio",
    dependencies=[Depends(require_roles(*ROLES_MARKETING))],
)
def enviar_recordatorio_post_rrss(post_id: str, db: Session = Depends(get_db)) -> dict:
    """Envía ahora mismo el email de recordatorio (texto + foto si la hay)
    a EMAIL_NOTIFICACIONES. No hay cron: este botón reemplaza el envío
    automático del día del post."""
    post = _obtener_post_rrss_o_404(db, post_id)
    email.notificar_recordatorio_post_rrss(post.fecha_programada, post.red_social, post.texto, post.foto_url)
    if post.estado == "BORRADOR":
        post.estado = "PROGRAMADO"
        db.commit()
    return {"enviado": True}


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
