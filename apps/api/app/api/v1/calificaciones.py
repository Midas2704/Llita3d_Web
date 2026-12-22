from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.models.comercial import CalificacionPedido, Cliente, Pedido
from app.schemas.comercial import (
    CalificacionRecienteResponse,
    ResenaProductoResponse,
    ResumenCalificacionesResponse,
    ResumenPorProducto,
    ResumenProductoResponse,
    ResumenProductosResponse,
)

router = APIRouter(prefix="/calificaciones", tags=["calificaciones"])


@router.get("/resumen", response_model=ResumenCalificacionesResponse)
def resumen(db: Session = Depends(get_db)) -> ResumenCalificacionesResponse:
    """Público: usado en la home para el contador real de clientes
    satisfechos (calificaciones de 4 o 5 estrellas)."""
    total = db.scalar(select(func.count()).select_from(CalificacionPedido)) or 0
    promedio = db.scalar(select(func.avg(CalificacionPedido.estrellas)))
    stmt_satisfechos = (
        select(func.count()).select_from(CalificacionPedido).where(CalificacionPedido.estrellas >= 4)
    )
    satisfechos = db.scalar(stmt_satisfechos) or 0
    promedio_redondeado = round(float(promedio), 1) if promedio is not None else 0.0
    return ResumenCalificacionesResponse(total=total, promedio=promedio_redondeado, satisfechos=satisfechos)


@router.get("/recientes", response_model=list[CalificacionRecienteResponse])
def recientes(
    limite: int = Query(default=6, ge=1, le=20), db: Session = Depends(get_db)
) -> list[CalificacionRecienteResponse]:
    """Público: reseñas reales (4-5 estrellas, con comentario) para mostrar
    en la home ("Tu opinión nos importa"). Solo el primer nombre del
    cliente, por privacidad."""
    stmt = (
        select(CalificacionPedido, Pedido.producto_nombre, Cliente.nombre)
        .join(Pedido, Pedido.id == CalificacionPedido.pedido_id)
        .join(Cliente, Cliente.id == Pedido.cliente_id)
        .where(CalificacionPedido.estrellas >= 4)
        .where(CalificacionPedido.comentario.is_not(None))
        .where(func.length(func.trim(CalificacionPedido.comentario)) > 0)
        .order_by(CalificacionPedido.creado_en.desc())
        .limit(limite)
    )
    filas = db.execute(stmt).all()
    return [
        CalificacionRecienteResponse(
            estrellas=calificacion.estrellas,
            comentario=(calificacion.comentario or "").strip(),
            nombreCliente=nombre_cliente.strip().split(" ")[0] if nombre_cliente else "Cliente",
            productoNombre=producto_nombre,
        )
        for calificacion, producto_nombre, nombre_cliente in filas
    ]


@router.get("/producto/{producto_slug}", response_model=ResumenProductoResponse)
def resumen_producto(producto_slug: str, db: Session = Depends(get_db)) -> ResumenProductoResponse:
    """Público: reseñas reales (con o sin comentario) de un producto puntual
    (catálogo o tienda, por producto_slug del pedido), usado en
    /producto/[slug] y /tienda/[id]."""
    stmt = (
        select(CalificacionPedido, Cliente.nombre)
        .join(Pedido, Pedido.id == CalificacionPedido.pedido_id)
        .join(Cliente, Cliente.id == Pedido.cliente_id)
        .where(Pedido.producto_slug == producto_slug)
        .order_by(CalificacionPedido.creado_en.desc())
    )
    filas = db.execute(stmt).all()
    total = len(filas)
    promedio = round(sum(c.estrellas for c, _ in filas) / total, 1) if total else 0.0
    resenas = [
        ResenaProductoResponse(
            estrellas=calificacion.estrellas,
            comentario=(calificacion.comentario or "").strip() or None,
            nombreCliente=nombre.strip().split(" ")[0] if nombre else "Cliente",
            creadoEn=calificacion.creado_en,
        )
        for calificacion, nombre in filas
    ]
    return ResumenProductoResponse(
        productoSlug=producto_slug, promedio=promedio, total=total, resenas=resenas
    )


@router.get("/por-producto", response_model=ResumenProductosResponse)
def resumen_por_producto(db: Session = Depends(get_db)) -> ResumenProductosResponse:
    """Público: promedio/total agregado por producto_slug, para mostrar la
    estrella en las cards de /catalogo y /tienda sin un request por card."""
    stmt = (
        select(Pedido.producto_slug, CalificacionPedido.estrellas)
        .join(Pedido, Pedido.id == CalificacionPedido.pedido_id)
    )
    filas = db.execute(stmt).all()
    acumulado: dict[str, list[int]] = {}
    for slug, estrellas in filas:
        acumulado.setdefault(slug, []).append(estrellas)
    resumenes = {
        slug: ResumenPorProducto(promedio=round(sum(valores) / len(valores), 1), total=len(valores))
        for slug, valores in acumulado.items()
    }
    return ResumenProductosResponse(resumenes=resumenes)
