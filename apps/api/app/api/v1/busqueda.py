from fastapi import APIRouter, Depends
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.models.catalogo import ProductoCatalogo, ProductoTienda
from app.models.marketing import TrabajoPortafolio
from app.schemas.busqueda import BusquedaResponse, ResultadoBusqueda, SeccionBusqueda

router = APIRouter(prefix="/buscar", tags=["busqueda"])

MAXIMO_POR_SECCION = 3


def _buscar_catalogo(db: Session, patron: str) -> list[ResultadoBusqueda]:
    stmt = (
        select(ProductoCatalogo)
        .where(ProductoCatalogo.visible.is_(True))
        .where(
            or_(
                ProductoCatalogo.nombre.ilike(patron),
                ProductoCatalogo.descripcion.ilike(patron),
            )
        )
        .order_by(ProductoCatalogo.creado_en.desc())
        .limit(MAXIMO_POR_SECCION)
    )
    productos = db.scalars(stmt).all()
    return [
        ResultadoBusqueda(
            id=p.slug,
            titulo=p.nombre,
            descripcion=p.descripcion,
            url=f"/catalogo/{p.slug}",
        )
        for p in productos
    ]


def _buscar_tienda(db: Session, patron: str) -> list[ResultadoBusqueda]:
    stmt = (
        select(ProductoTienda)
        .where(ProductoTienda.visible.is_(True))
        .where(
            or_(
                ProductoTienda.nombre.ilike(patron),
                ProductoTienda.descripcion.ilike(patron),
            )
        )
        .order_by(ProductoTienda.creado_en.desc())
        .limit(MAXIMO_POR_SECCION)
    )
    productos = db.scalars(stmt).all()
    return [
        ResultadoBusqueda(
            id=p.id,
            titulo=p.nombre,
            descripcion=p.descripcion,
            url=f"/tienda/{p.id}",
        )
        for p in productos
    ]


def _buscar_portafolio(db: Session, patron: str) -> list[ResultadoBusqueda]:
    stmt = (
        select(TrabajoPortafolio)
        .where(TrabajoPortafolio.visible.is_(True))
        .where(
            or_(
                TrabajoPortafolio.titulo.ilike(patron),
                TrabajoPortafolio.descripcion.ilike(patron),
                TrabajoPortafolio.categoria.ilike(patron),
            )
        )
        .order_by(TrabajoPortafolio.orden)
        .limit(MAXIMO_POR_SECCION)
    )
    trabajos = db.scalars(stmt).all()
    return [
        ResultadoBusqueda(
            id=str(t.id),
            titulo=t.titulo,
            descripcion=t.descripcion,
            url=f"/portafolio/{t.id}",
        )
        for t in trabajos
    ]


# Blog aún no existe como tabla en el sitio (RF-WEB-BUS, 22 dic 2026): la
# sección queda declarada en SECCIONES para que el frontend ya la liste en el
# orden correcto, y se completa sola apenas exista una tabla de blog real.
SECCIONES: list[tuple[str, str, object]] = [
    ("catalogo", "Catálogo", _buscar_catalogo),
    ("tienda", "Tienda", _buscar_tienda),
    ("portafolio", "Portafolio", _buscar_portafolio),
]


@router.get("", response_model=BusquedaResponse)
def buscar(q: str = "", db: Session = Depends(get_db)) -> BusquedaResponse:
    termino = q.strip()
    if not termino:
        return BusquedaResponse(query=termino, secciones=[], total=0)

    patron = f"%{termino}%"
    secciones: list[SeccionBusqueda] = []
    total = 0
    for clave, etiqueta, buscador in SECCIONES:
        items = buscador(db, patron)
        if items:
            secciones.append(SeccionBusqueda(seccion=clave, etiqueta=etiqueta, items=items))
            total += len(items)

    return BusquedaResponse(query=termino, secciones=secciones, total=total)
