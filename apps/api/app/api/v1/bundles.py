import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_cliente, get_current_user
from app.db.base import get_db
from app.models.bundles import Bundle, BundleItem
from app.models.catalogo import ProductoCatalogo, ProductoTienda
from app.models.comercial import Cliente
from app.schemas.bundles import (
    ActualizarBundleRequest,
    BundleItemInput,
    BundleResponse,
    CrearBundleRequest,
)

router = APIRouter(prefix="/bundles", tags=["bundles"])


def _resolver_items(items: list[BundleItemInput], db: Session) -> list[BundleItem]:
    """Valida cada ítem contra el catálogo/tienda real y toma una foto de su
    nombre/precio actual, para que el precio normal del bundle ("ahorras $X")
    no cambie después si el producto original cambia de precio."""
    resueltos: list[BundleItem] = []
    for item in items:
        if item.productoTipo == "catalogo":
            producto = db.get(ProductoCatalogo, item.productoId)
            if producto is None:
                mensaje = f"Producto de catálogo no encontrado: {item.productoId}"
                raise HTTPException(status.HTTP_404_NOT_FOUND, mensaje)
            nombre, precio = producto.nombre, producto.precio_desde
        else:
            producto = db.get(ProductoTienda, item.productoId)
            if producto is None:
                mensaje = f"Producto de tienda no encontrado: {item.productoId}"
                raise HTTPException(status.HTTP_404_NOT_FOUND, mensaje)
            nombre, precio = producto.nombre, producto.precio
        resueltos.append(
            BundleItem(
                producto_tipo=item.productoTipo,
                producto_id=item.productoId,
                producto_nombre=nombre,
                precio_unitario=precio,
                cantidad=item.cantidad,
            )
        )
    return resueltos


def _con_items(db: Session, bundle_id: str) -> Bundle | None:
    stmt = select(Bundle).options(selectinload(Bundle.items)).where(Bundle.id == bundle_id)
    return db.scalar(stmt)


@router.get("", response_model=list[BundleResponse])
def listar(db: Session = Depends(get_db)) -> list[BundleResponse]:
    stmt = select(Bundle).options(selectinload(Bundle.items)).order_by(Bundle.creado_en.desc())
    bundles = db.scalars(stmt).all()
    return [BundleResponse.from_model(b) for b in bundles]


@router.get("/{bundle_id}", response_model=BundleResponse)
def obtener(bundle_id: str, db: Session = Depends(get_db)) -> BundleResponse:
    bundle = _con_items(db, bundle_id)
    if bundle is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pack no encontrado")
    return BundleResponse.from_model(bundle)


@router.post("", response_model=BundleResponse, status_code=status.HTTP_201_CREATED)
def crear(
    payload: CrearBundleRequest, _user=Depends(get_current_user), db: Session = Depends(get_db)
) -> BundleResponse:
    items = _resolver_items(payload.items, db)
    bundle = Bundle(
        id=f"bundle-{uuid.uuid4().hex[:12]}",
        nombre=payload.nombre,
        descripcion=payload.descripcion,
        imagen=payload.imagen,
        precio=payload.precio,
        estado=payload.estado,
        stock=payload.stock,
        visible=payload.visible,
        items=items,
    )
    db.add(bundle)
    db.commit()
    bundle = _con_items(db, bundle.id)
    return BundleResponse.from_model(bundle)


@router.patch("/{bundle_id}", response_model=BundleResponse)
def actualizar(
    bundle_id: str,
    payload: ActualizarBundleRequest,
    _user=Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BundleResponse:
    bundle = _con_items(db, bundle_id)
    if bundle is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pack no encontrado")
    datos = payload.model_dump(exclude_unset=True, exclude={"items"})
    columnas = {
        "nombre": "nombre",
        "descripcion": "descripcion",
        "imagen": "imagen",
        "precio": "precio",
        "estado": "estado",
        "stock": "stock",
        "visible": "visible",
    }
    for campo, valor in datos.items():
        setattr(bundle, columnas[campo], valor)
    if payload.items is not None:
        bundle.items = _resolver_items(payload.items, db)
    db.commit()
    bundle = _con_items(db, bundle_id)
    return BundleResponse.from_model(bundle)


@router.delete("/{bundle_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar(bundle_id: str, _user=Depends(get_current_user), db: Session = Depends(get_db)) -> None:
    bundle = db.get(Bundle, bundle_id)
    if bundle is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pack no encontrado")
    db.delete(bundle)
    db.commit()


@router.patch("/{bundle_id}/descontar-stock", response_model=BundleResponse)
def descontar_stock(
    bundle_id: str,
    cantidad: int,
    cliente: Cliente = Depends(get_current_cliente),
    db: Session = Depends(get_db),
) -> BundleResponse:
    """Reserva stock al confirmarse una compra de un pack (ver POST
    /pedidos/compra-directa, que debe llamarse antes). Mismo patrón que
    PATCH /tienda/{id}/descontar-stock."""
    del cliente  # solo exige que la compra venga de un cliente autenticado
    bundle = _con_items(db, bundle_id)
    if bundle is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pack no encontrado.")
    if bundle.estado != "DISPONIBLE" or not bundle.visible or bundle.stock < cantidad:
        raise HTTPException(status.HTTP_409_CONFLICT, "Este pack ya no tiene stock disponible.")
    bundle.stock -= cantidad
    if bundle.stock <= 0:
        bundle.estado = "AGOTADO"
    db.commit()
    bundle = _con_items(db, bundle_id)
    return BundleResponse.from_model(bundle)
