import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_cliente
from app.db.base import get_db
from app.models.catalogo import ProductoCatalogo, ProductoTienda
from app.models.comercial import Cliente, Favorito, ItemFavoritoTipo
from app.models.marketing import TrabajoPortafolio
from app.schemas.comercial import FavoritoRequest, FavoritoResponse

router = APIRouter(prefix="/favoritos", tags=["favoritos"])


def _parse_uuid(valor: str) -> uuid.UUID | None:
    try:
        return uuid.UUID(valor)
    except ValueError:
        return None


def _detalle_favorito(db: Session, favorito: Favorito) -> FavoritoResponse:
    """Resuelve el detalle del item (nombre/imagen/precio) según su origen.
    Si el item ya no existe (fue borrado), igual se devuelve el favorito
    marcado como no disponible, en vez de omitirlo silenciosamente."""
    if favorito.item_tipo == ItemFavoritoTipo.PRODUCTO:
        producto = db.scalar(select(ProductoCatalogo).where(ProductoCatalogo.slug == favorito.item_id))
        if producto is None:
            return FavoritoResponse(
                itemTipo=favorito.item_tipo,
                itemId=favorito.item_id,
                nombre="Producto eliminado",
                imagenUrl=None,
                precio=None,
                slugOrId=favorito.item_id,
                disponible=False,
                creadoEn=favorito.created_at,
            )
        return FavoritoResponse(
            itemTipo=favorito.item_tipo,
            itemId=favorito.item_id,
            nombre=producto.nombre,
            imagenUrl=producto.imagenes[0] if producto.imagenes else None,
            precio=float(producto.precio_desde),
            slugOrId=producto.slug,
            disponible=producto.visible,
            creadoEn=favorito.created_at,
        )

    if favorito.item_tipo == ItemFavoritoTipo.TIENDA:
        producto = db.scalar(select(ProductoTienda).where(ProductoTienda.id == favorito.item_id))
        if producto is None:
            return FavoritoResponse(
                itemTipo=favorito.item_tipo,
                itemId=favorito.item_id,
                nombre="Producto eliminado",
                imagenUrl=None,
                precio=None,
                slugOrId=favorito.item_id,
                disponible=False,
                creadoEn=favorito.created_at,
            )
        return FavoritoResponse(
            itemTipo=favorito.item_tipo,
            itemId=favorito.item_id,
            nombre=producto.nombre,
            imagenUrl=producto.imagen,
            precio=float(producto.precio),
            slugOrId=producto.id,
            disponible=producto.visible and producto.estado != "AGOTADO",
            creadoEn=favorito.created_at,
        )

    trabajo = db.scalar(
        select(TrabajoPortafolio).where(TrabajoPortafolio.id == _parse_uuid(favorito.item_id))
    )
    if trabajo is None:
        return FavoritoResponse(
            itemTipo=favorito.item_tipo,
            itemId=favorito.item_id,
            nombre="Trabajo eliminado",
            imagenUrl=None,
            precio=None,
            slugOrId=favorito.item_id,
            disponible=False,
            creadoEn=favorito.created_at,
        )
    return FavoritoResponse(
        itemTipo=favorito.item_tipo,
        itemId=favorito.item_id,
        nombre=trabajo.titulo,
        imagenUrl=trabajo.imagen_url,
        precio=None,
        slugOrId=str(trabajo.id),
        disponible=trabajo.visible,
        creadoEn=favorito.created_at,
    )


@router.get("", response_model=list[FavoritoResponse])
def listar(
    cliente: Cliente = Depends(get_current_cliente), db: Session = Depends(get_db)
) -> list[FavoritoResponse]:
    favoritos = db.scalars(
        select(Favorito).where(Favorito.cliente_id == cliente.id).order_by(Favorito.created_at.desc())
    ).all()
    return [_detalle_favorito(db, favorito) for favorito in favoritos]


@router.post("", response_model=FavoritoResponse, status_code=status.HTTP_201_CREATED)
def agregar(
    payload: FavoritoRequest,
    cliente: Cliente = Depends(get_current_cliente),
    db: Session = Depends(get_db),
) -> FavoritoResponse:
    existente = db.scalar(
        select(Favorito).where(
            Favorito.cliente_id == cliente.id,
            Favorito.item_tipo == payload.itemTipo,
            Favorito.item_id == payload.itemId,
        )
    )
    if existente is not None:
        return _detalle_favorito(db, existente)

    favorito = Favorito(cliente_id=cliente.id, item_tipo=payload.itemTipo, item_id=payload.itemId)
    db.add(favorito)
    db.commit()
    db.refresh(favorito)
    return _detalle_favorito(db, favorito)


@router.delete("/{item_tipo}/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def quitar(
    item_tipo: ItemFavoritoTipo,
    item_id: str,
    cliente: Cliente = Depends(get_current_cliente),
    db: Session = Depends(get_db),
) -> None:
    favorito = db.scalar(
        select(Favorito).where(
            Favorito.cliente_id == cliente.id,
            Favorito.item_tipo == item_tipo,
            Favorito.item_id == item_id,
        )
    )
    if favorito is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Favorito no encontrado.")
    db.delete(favorito)
    db.commit()
