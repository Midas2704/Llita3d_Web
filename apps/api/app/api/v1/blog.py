import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.db.base import get_db
from app.models.blog import ArticuloBlog
from app.models.rbac import RoleName
from app.schemas.blog import (
    ActualizarArticuloBlogRequest,
    ArticuloBlogResponse,
    ArticuloBlogResumenResponse,
    CrearArticuloBlogRequest,
)

router = APIRouter(prefix="/blog", tags=["blog"])

ROLES_BLOG = (RoleName.SUPERADMIN, RoleName.COMERCIAL, RoleName.MARKETING)


def _obtener_o_404(db: Session, articulo_id: str) -> ArticuloBlog:
    try:
        id_valido = uuid.UUID(articulo_id)
    except ValueError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Artículo no encontrado.") from exc
    articulo = db.get(ArticuloBlog, id_valido)
    if articulo is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Artículo no encontrado.")
    return articulo


def _validar_slug_disponible(db: Session, slug: str, excluir_id: uuid.UUID | None = None) -> None:
    stmt = select(ArticuloBlog).where(ArticuloBlog.slug == slug)
    if excluir_id is not None:
        stmt = stmt.where(ArticuloBlog.id != excluir_id)
    if db.scalar(stmt) is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "Ya existe un artículo con ese slug.")


@router.get("/publico", response_model=list[ArticuloBlogResumenResponse])
def listar_publico(db: Session = Depends(get_db)) -> list[ArticuloBlogResumenResponse]:
    articulos = db.scalars(
        select(ArticuloBlog)
        .where(ArticuloBlog.publicado.is_(True))
        .order_by(ArticuloBlog.orden, ArticuloBlog.created_at.desc())
    ).all()
    return [ArticuloBlogResumenResponse.from_model(a) for a in articulos]


@router.get("/publico/{slug}", response_model=ArticuloBlogResponse)
def obtener_publico(slug: str, db: Session = Depends(get_db)) -> ArticuloBlogResponse:
    articulo = db.scalar(
        select(ArticuloBlog).where(ArticuloBlog.slug == slug, ArticuloBlog.publicado.is_(True))
    )
    if articulo is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Artículo no encontrado.")
    return ArticuloBlogResponse.from_model(articulo)


@router.get(
    "", response_model=list[ArticuloBlogResponse], dependencies=[Depends(require_roles(*ROLES_BLOG))]
)
def listar(db: Session = Depends(get_db)) -> list[ArticuloBlogResponse]:
    articulos = db.scalars(
        select(ArticuloBlog).order_by(ArticuloBlog.orden, ArticuloBlog.created_at.desc())
    ).all()
    return [ArticuloBlogResponse.from_model(a) for a in articulos]


@router.post(
    "",
    response_model=ArticuloBlogResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(*ROLES_BLOG))],
)
def crear(payload: CrearArticuloBlogRequest, db: Session = Depends(get_db)) -> ArticuloBlogResponse:
    _validar_slug_disponible(db, payload.slug)
    orden = db.scalar(select(ArticuloBlog.orden).order_by(ArticuloBlog.orden.desc())) or 0
    articulo = ArticuloBlog(
        titulo=payload.titulo,
        slug=payload.slug,
        resumen=payload.resumen,
        contenido=payload.contenido,
        imagen_destacada=payload.imagenDestacada,
        publicado=payload.publicado,
        orden=orden + 1,
    )
    db.add(articulo)
    db.commit()
    db.refresh(articulo)
    return ArticuloBlogResponse.from_model(articulo)


@router.put(
    "/{articulo_id}",
    response_model=ArticuloBlogResponse,
    dependencies=[Depends(require_roles(*ROLES_BLOG))],
)
def actualizar(
    articulo_id: str, payload: ActualizarArticuloBlogRequest, db: Session = Depends(get_db)
) -> ArticuloBlogResponse:
    articulo = _obtener_o_404(db, articulo_id)
    _validar_slug_disponible(db, payload.slug, excluir_id=articulo.id)
    articulo.titulo = payload.titulo
    articulo.slug = payload.slug
    articulo.resumen = payload.resumen
    articulo.contenido = payload.contenido
    articulo.imagen_destacada = payload.imagenDestacada
    articulo.publicado = payload.publicado
    db.commit()
    db.refresh(articulo)
    return ArticuloBlogResponse.from_model(articulo)


@router.delete(
    "/{articulo_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_roles(*ROLES_BLOG))],
)
def eliminar(articulo_id: str, db: Session = Depends(get_db)) -> None:
    articulo = _obtener_o_404(db, articulo_id)
    db.delete(articulo)
    db.commit()
