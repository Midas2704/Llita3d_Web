from fastapi import APIRouter, Depends
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_cliente
from app.db.base import get_db
from app.models.catalogo import ProductoTienda
from app.models.comercial import CarritoItem, Cliente
from app.schemas.comercial import GuardarCarritoRequest, ItemCarritoGuardadoResponse

router = APIRouter(prefix="/carrito", tags=["carrito"])


def _respuesta(
    items: list[CarritoItem], productos: dict[str, ProductoTienda]
) -> list[ItemCarritoGuardadoResponse]:
    respuesta = []
    for item in items:
        producto = productos.get(item.producto_tienda_id)
        if producto is None:
            continue
        respuesta.append(
            ItemCarritoGuardadoResponse(
                productoId=producto.id,
                nombre=producto.nombre,
                precio=producto.precio,
                imagen=producto.imagen,
                cantidad=item.cantidad,
                stockDisponible=producto.stock,
            )
        )
    return respuesta


@router.get("", response_model=list[ItemCarritoGuardadoResponse])
def obtener_carrito(
    cliente: Cliente = Depends(get_current_cliente), db: Session = Depends(get_db)
) -> list[ItemCarritoGuardadoResponse]:
    """Carrito guardado del cliente (dominio CLI), para sincronizarlo entre
    dispositivos. El carrito de invitado (sin sesión) solo vive en
    localStorage, ver CartContext.tsx."""
    items = list(db.scalars(select(CarritoItem).where(CarritoItem.cliente_id == cliente.id)))
    if not items:
        return []
    ids = [item.producto_tienda_id for item in items]
    productos = {p.id: p for p in db.scalars(select(ProductoTienda).where(ProductoTienda.id.in_(ids)))}
    return _respuesta(items, productos)


@router.put("", response_model=list[ItemCarritoGuardadoResponse])
def guardar_carrito(
    payload: GuardarCarritoRequest,
    cliente: Cliente = Depends(get_current_cliente),
    db: Session = Depends(get_db),
) -> list[ItemCarritoGuardadoResponse]:
    """Reemplaza por completo el carrito guardado del cliente (lo llama el
    frontend cada vez que cambia el carrito mientras hay sesión, y justo
    después de mergear el carrito de localStorage con el del servidor al
    iniciar sesión). Un producto que ya no existe, no tiene stock o está
    oculto/agotado se descarta en silencio en vez de fallar toda la
    operación."""
    ids = [item.productoId for item in payload.items]
    productos = (
        {p.id: p for p in db.scalars(select(ProductoTienda).where(ProductoTienda.id.in_(ids)))} if ids else {}
    )

    db.execute(delete(CarritoItem).where(CarritoItem.cliente_id == cliente.id))

    nuevos: list[CarritoItem] = []
    for item in payload.items:
        producto = productos.get(item.productoId)
        if producto is None or not producto.visible or producto.estado != "DISPONIBLE" or producto.stock <= 0:
            continue
        cantidad = min(item.cantidad, producto.stock)
        nuevos.append(CarritoItem(cliente_id=cliente.id, producto_tienda_id=producto.id, cantidad=cantidad))

    db.add_all(nuevos)
    db.commit()
    return _respuesta(nuevos, productos)
