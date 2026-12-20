import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.config import settings
from app.db.base import get_db
from app.models.nosotros import MiembroEquipo, PaginaNosotros
from app.models.rbac import RoleName
from app.schemas.nosotros import (
    ActualizarMiembroEquipoRequest,
    ActualizarPaginaNosotrosRequest,
    MiembroEquipoResponse,
    PaginaNosotrosResponse,
    ReordenarMiembrosRequest,
)

router = APIRouter(prefix="/nosotros", tags=["nosotros"])

ROLES_NOSOTROS = (RoleName.SUPERADMIN, RoleName.MARKETING)

EXTENSIONES_PERMITIDAS = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}
TAMANO_MAXIMO_BYTES = 8 * 1024 * 1024


def _directorio_imagenes() -> Path:
    directorio = Path(settings.upload_dir) / "nosotros"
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
    return f"/uploads/nosotros/{nombre}"


def _obtener_pagina(db: Session) -> PaginaNosotros:
    pagina = db.get(PaginaNosotros, "global")
    if pagina is None:
        pagina = PaginaNosotros(id="global")
        db.add(pagina)
        db.commit()
        db.refresh(pagina)
    return pagina


def _obtener_miembro_o_404(db: Session, miembro_id: str) -> MiembroEquipo:
    try:
        id_valido = uuid.UUID(miembro_id)
    except ValueError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Integrante no encontrado") from exc
    miembro = db.get(MiembroEquipo, id_valido)
    if miembro is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Integrante no encontrado")
    return miembro


@router.get("/publico")
def obtener_publico(db: Session = Depends(get_db)) -> dict:
    """Pública: la consulta la página /nosotros. Solo incluye integrantes visibles."""
    pagina = _obtener_pagina(db)
    stmt = (
        select(MiembroEquipo)
        .where(MiembroEquipo.visible.is_(True))
        .order_by(MiembroEquipo.orden, MiembroEquipo.created_at)
    )
    miembros = db.scalars(stmt).all()
    return {
        "pagina": PaginaNosotrosResponse.from_model(pagina),
        "equipo": [MiembroEquipoResponse.from_model(m) for m in miembros],
    }


@router.get("", dependencies=[Depends(require_roles(*ROLES_NOSOTROS))])
def obtener_admin(db: Session = Depends(get_db)) -> dict:
    pagina = _obtener_pagina(db)
    stmt = select(MiembroEquipo).order_by(MiembroEquipo.orden, MiembroEquipo.created_at)
    miembros = db.scalars(stmt).all()
    return {
        "pagina": PaginaNosotrosResponse.from_model(pagina),
        "equipo": [MiembroEquipoResponse.from_model(m) for m in miembros],
    }


@router.put(
    "",
    response_model=PaginaNosotrosResponse,
    dependencies=[Depends(require_roles(*ROLES_NOSOTROS))],
)
def actualizar_pagina(
    payload: ActualizarPaginaNosotrosRequest, db: Session = Depends(get_db)
) -> PaginaNosotrosResponse:
    pagina = _obtener_pagina(db)
    datos = payload.model_dump(exclude_unset=True)
    campo_por_clave = {
        "intro": "intro",
        "mision": "mision",
        "porQueImpresion3d": "por_que_impresion_3d",
    }
    for clave, valor in datos.items():
        setattr(pagina, campo_por_clave[clave], valor)
    db.commit()
    db.refresh(pagina)
    return PaginaNosotrosResponse.from_model(pagina)


@router.post(
    "/miembros",
    response_model=MiembroEquipoResponse,
    status_code=201,
    dependencies=[Depends(require_roles(*ROLES_NOSOTROS))],
)
async def crear_miembro(
    nombre: str = Form(..., min_length=1, max_length=120),
    cargo: str = Form(default=""),
    descripcion: str = Form(default=""),
    visible: bool = Form(default=True),
    foto: UploadFile | None = File(default=None),
    db: Session = Depends(get_db),
) -> MiembroEquipoResponse:
    foto_url = None
    if foto is not None:
        contenido = await foto.read()
        foto_url = _guardar_imagen(foto, contenido)

    stmt_max_orden = select(MiembroEquipo.orden).order_by(MiembroEquipo.orden.desc()).limit(1)
    maximo_orden = db.scalar(stmt_max_orden)
    miembro = MiembroEquipo(
        nombre=nombre,
        cargo=cargo,
        descripcion=descripcion,
        foto_url=foto_url,
        orden=(maximo_orden or 0) + 1,
        visible=visible,
    )
    db.add(miembro)
    db.commit()
    db.refresh(miembro)
    return MiembroEquipoResponse.from_model(miembro)


@router.patch(
    "/miembros/orden",
    response_model=list[MiembroEquipoResponse],
    dependencies=[Depends(require_roles(*ROLES_NOSOTROS))],
)
def reordenar_miembros(
    payload: ReordenarMiembrosRequest, db: Session = Depends(get_db)
) -> list[MiembroEquipoResponse]:
    for item in payload.items:
        miembro = _obtener_miembro_o_404(db, item.id)
        miembro.orden = item.orden
    db.commit()
    stmt = select(MiembroEquipo).order_by(MiembroEquipo.orden, MiembroEquipo.created_at)
    miembros = db.scalars(stmt).all()
    return [MiembroEquipoResponse.from_model(m) for m in miembros]


@router.patch(
    "/miembros/{miembro_id}",
    response_model=MiembroEquipoResponse,
    dependencies=[Depends(require_roles(*ROLES_NOSOTROS))],
)
def actualizar_miembro(
    miembro_id: str, payload: ActualizarMiembroEquipoRequest, db: Session = Depends(get_db)
) -> MiembroEquipoResponse:
    miembro = _obtener_miembro_o_404(db, miembro_id)
    datos = payload.model_dump(exclude_unset=True)
    for campo, valor in datos.items():
        setattr(miembro, campo, valor)
    db.commit()
    db.refresh(miembro)
    return MiembroEquipoResponse.from_model(miembro)


@router.put(
    "/miembros/{miembro_id}/foto",
    response_model=MiembroEquipoResponse,
    dependencies=[Depends(require_roles(*ROLES_NOSOTROS))],
)
async def reemplazar_foto_miembro(
    miembro_id: str, foto: UploadFile = File(...), db: Session = Depends(get_db)
) -> MiembroEquipoResponse:
    miembro = _obtener_miembro_o_404(db, miembro_id)
    contenido = await foto.read()
    miembro.foto_url = _guardar_imagen(foto, contenido)
    db.commit()
    db.refresh(miembro)
    return MiembroEquipoResponse.from_model(miembro)


@router.delete(
    "/miembros/{miembro_id}", status_code=204, dependencies=[Depends(require_roles(*ROLES_NOSOTROS))]
)
def eliminar_miembro(miembro_id: str, db: Session = Depends(get_db)) -> None:
    miembro = _obtener_miembro_o_404(db, miembro_id)
    db.delete(miembro)
    db.commit()
