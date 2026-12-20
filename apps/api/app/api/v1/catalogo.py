import re
import unicodedata
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_cliente, get_current_user
from app.db.base import get_db
from app.models.catalogo import ProductoCatalogo, ProductoTienda
from app.models.comercial import Cliente
from app.schemas.catalogo import (
    ActualizarProductoRequest,
    ActualizarProductoTiendaRequest,
    CrearProductoRequest,
    CrearProductoTiendaRequest,
    ProductoResponse,
    ProductoTiendaResponse,
)

router = APIRouter(prefix="/catalogo", tags=["catalogo"])
router_tienda = APIRouter(prefix="/tienda", tags=["tienda"])


def _slugificar(texto: str) -> str:
    normalizado = unicodedata.normalize("NFD", texto.lower())
    sin_acentos = "".join(c for c in normalizado if unicodedata.category(c) != "Mn")
    slug = re.sub(r"[^a-z0-9]+", "-", sin_acentos)
    return slug.strip("-")


def _precio_con_descuento(precio_base: int, precio_original: int | None, descuento_pct: int | None) -> int:
    """Si hay un % de descuento activo, el precio final se calcula desde
    precio_original para no tener que tocar el checkout/cotizador, que solo
    leen el precio final (precio_desde/precio)."""
    if descuento_pct and precio_original is not None:
        return round(float(precio_original) * (1 - descuento_pct / 100))
    if precio_original is not None:
        return round(float(precio_original))
    return precio_base


@router.get("", response_model=list[ProductoResponse])
def listar(db: Session = Depends(get_db)) -> list[ProductoResponse]:
    productos = db.scalars(select(ProductoCatalogo).order_by(ProductoCatalogo.creado_en)).all()
    return [ProductoResponse.from_model(p) for p in productos]


@router.get("/{slug}", response_model=ProductoResponse)
def obtener(slug: str, db: Session = Depends(get_db)) -> ProductoResponse:
    producto = db.get(ProductoCatalogo, slug)
    if producto is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Producto no encontrado")
    return ProductoResponse.from_model(producto)


@router.post("", response_model=ProductoResponse, status_code=status.HTTP_201_CREATED)
def crear(
    payload: CrearProductoRequest, _user=Depends(get_current_user), db: Session = Depends(get_db)
) -> ProductoResponse:
    base = _slugificar(payload.slug) if payload.slug and payload.slug.strip() else _slugificar(payload.nombre)
    slug = base
    intento = 2
    while db.get(ProductoCatalogo, slug) is not None:
        slug = f"{base}-{intento}"
        intento += 1

    producto = ProductoCatalogo(
        slug=slug,
        nombre=payload.nombre,
        categoria_slug=payload.categoriaSlug,
        descripcion=payload.descripcion,
        especificaciones=payload.especificaciones,
        personalizacion=payload.personalizacion,
        colores=payload.colores,
        precio_desde=_precio_con_descuento(payload.precioDesde, payload.precioOriginal, payload.descuentoPct),
        precio_original=payload.precioOriginal,
        descuento_pct=payload.descuentoPct,
        descuento_volumen=payload.descuentoVolumen,
        plazo_estimado=payload.plazoEstimado,
        imagenes=payload.imagenes,
        destacado=payload.destacado,
        visible=payload.visible,
    )
    db.add(producto)
    db.commit()
    db.refresh(producto)
    return ProductoResponse.from_model(producto)


@router.patch("/{slug}", response_model=ProductoResponse)
def actualizar(
    slug: str,
    payload: ActualizarProductoRequest,
    _user=Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProductoResponse:
    producto = db.get(ProductoCatalogo, slug)
    if producto is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Producto no encontrado")
    datos = payload.model_dump(exclude_unset=True)
    columnas = {
        "nombre": "nombre",
        "categoriaSlug": "categoria_slug",
        "descripcion": "descripcion",
        "especificaciones": "especificaciones",
        "personalizacion": "personalizacion",
        "colores": "colores",
        "precioDesde": "precio_desde",
        "precioOriginal": "precio_original",
        "descuentoPct": "descuento_pct",
        "descuentoVolumen": "descuento_volumen",
        "plazoEstimado": "plazo_estimado",
        "imagenes": "imagenes",
        "destacado": "destacado",
        "visible": "visible",
    }
    for campo, valor in datos.items():
        setattr(producto, columnas[campo], valor)
    if {"precioDesde", "precioOriginal", "descuentoPct"} & datos.keys():
        producto.precio_desde = _precio_con_descuento(
            producto.precio_desde, producto.precio_original, producto.descuento_pct
        )
    db.commit()
    db.refresh(producto)
    return ProductoResponse.from_model(producto)


@router.delete("/{slug}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar(slug: str, _user=Depends(get_current_user), db: Session = Depends(get_db)) -> None:
    producto = db.get(ProductoCatalogo, slug)
    if producto is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Producto no encontrado")
    db.delete(producto)
    db.commit()


# --- Tienda de compra inmediata (/tienda, /admin/tienda) ---


@router_tienda.get("", response_model=list[ProductoTiendaResponse])
def listar_tienda(db: Session = Depends(get_db)) -> list[ProductoTiendaResponse]:
    productos = db.scalars(select(ProductoTienda).order_by(ProductoTienda.creado_en.desc())).all()
    return [ProductoTiendaResponse.from_model(p) for p in productos]


@router_tienda.get("/{producto_id}", response_model=ProductoTiendaResponse)
def obtener_tienda(producto_id: str, db: Session = Depends(get_db)) -> ProductoTiendaResponse:
    producto = db.get(ProductoTienda, producto_id)
    if producto is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Producto no encontrado")
    return ProductoTiendaResponse.from_model(producto)


@router_tienda.post("", response_model=ProductoTiendaResponse, status_code=status.HTTP_201_CREATED)
def crear_tienda(
    payload: CrearProductoTiendaRequest, _user=Depends(get_current_user), db: Session = Depends(get_db)
) -> ProductoTiendaResponse:
    producto = ProductoTienda(
        id=f"tienda-{uuid.uuid4().hex[:12]}",
        nombre=payload.nombre,
        descripcion=payload.descripcion,
        categoria_slug=payload.categoriaSlug,
        precio=_precio_con_descuento(payload.precio, payload.precioOriginal, payload.descuentoPct),
        precio_original=payload.precioOriginal,
        descuento_pct=payload.descuentoPct,
        estado=payload.estado,
        stock=payload.stock,
        imagen=payload.imagen,
        visible=payload.visible,
    )
    db.add(producto)
    db.commit()
    db.refresh(producto)
    return ProductoTiendaResponse.from_model(producto)


@router_tienda.patch("/{producto_id}", response_model=ProductoTiendaResponse)
def actualizar_tienda(
    producto_id: str,
    payload: ActualizarProductoTiendaRequest,
    _user=Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProductoTiendaResponse:
    producto = db.get(ProductoTienda, producto_id)
    if producto is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Producto no encontrado")
    datos = payload.model_dump(exclude_unset=True)
    columnas = {
        "nombre": "nombre",
        "descripcion": "descripcion",
        "categoriaSlug": "categoria_slug",
        "precio": "precio",
        "precioOriginal": "precio_original",
        "descuentoPct": "descuento_pct",
        "estado": "estado",
        "stock": "stock",
        "imagen": "imagen",
        "visible": "visible",
    }
    for campo, valor in datos.items():
        setattr(producto, columnas[campo], valor)
    if {"precio", "precioOriginal", "descuentoPct"} & datos.keys():
        producto.precio = _precio_con_descuento(
            producto.precio, producto.precio_original, producto.descuento_pct
        )
    db.commit()
    db.refresh(producto)
    return ProductoTiendaResponse.from_model(producto)


@router_tienda.delete("/{producto_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar_tienda(producto_id: str, _user=Depends(get_current_user), db: Session = Depends(get_db)) -> None:
    producto = db.get(ProductoTienda, producto_id)
    if producto is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Producto no encontrado")
    db.delete(producto)
    db.commit()


@router_tienda.patch("/{producto_id}/descontar-stock", response_model=ProductoTiendaResponse)
def descontar_stock(
    producto_id: str,
    cantidad: int,
    cliente: Cliente = Depends(get_current_cliente),
    db: Session = Depends(get_db),
) -> ProductoTiendaResponse:
    """Reserva stock al confirmarse una compra inmediata desde /tienda (ver
    POST /pedidos/compra-directa, que debe llamarse antes). Si el stock llega
    a 0, el producto pasa a AGOTADO automáticamente."""
    del cliente  # solo exige que la compra venga de un cliente autenticado
    producto = db.get(ProductoTienda, producto_id)
    if producto is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Producto no encontrado.")
    if producto.estado != "DISPONIBLE" or not producto.visible or producto.stock < cantidad:
        raise HTTPException(status.HTTP_409_CONFLICT, "Este producto ya no tiene stock disponible.")
    producto.stock -= cantidad
    if producto.stock <= 0:
        producto.estado = "AGOTADO"
    db.commit()
    db.refresh(producto)
    return ProductoTiendaResponse.from_model(producto)
