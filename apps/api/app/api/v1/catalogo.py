import re
import unicodedata
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_cliente, get_current_cliente_opcional, get_current_user, require_roles
from app.api.v1.calculadora import _asegurar_configuracion
from app.core.rate_limit import client_ip, preguntas_producto_limiter
from app.db.base import get_db
from app.models.catalogo import CategoriaCatalogo, PreguntaProducto, ProductoCatalogo, ProductoTienda
from app.models.comercial import Cliente, ItemPedido, Pedido
from app.models.produccion import ItemInventario
from app.models.rbac import RoleName
from app.schemas.catalogo import (
    ACABADOS_CONFIGURADOR,
    ESCALAS_CONFIGURADOR_PCT,
    ActualizarCategoriaCatalogoRequest,
    ActualizarProductoRequest,
    ActualizarProductoTiendaRequest,
    CategoriaCatalogoResponse,
    CrearCategoriaCatalogoRequest,
    CrearPreguntaProductoRequest,
    CrearProductoRequest,
    CrearProductoTiendaRequest,
    OpcionColorConfigurador,
    OpcionesProductoResponse,
    PrecioEstimadoRequest,
    PrecioEstimadoResponse,
    PreguntaProductoResponse,
    ProductoResponse,
    ProductoTiendaResponse,
    ReordenarCategoriasCatalogoRequest,
)

router = APIRouter(prefix="/catalogo", tags=["catalogo"])
router_tienda = APIRouter(prefix="/tienda", tags=["tienda"])

ROLES_CATEGORIAS = (RoleName.SUPERADMIN, RoleName.COMERCIAL)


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


LIMITE_POPULARES = 3


def _top_populares(db: Session, slugs_validos: set[str], limite: int = LIMITE_POPULARES) -> set[str]:
    """Top N slugs/ids más pedidos, contando tanto pedidos de un solo producto
    (Pedido.producto_slug) como ítems de carritos con varios productos
    (ItemPedido, que solo existen para pedidos de carrito). Un pedido de
    carrito de un solo producto ya queda identificado por su producto_slug
    real (no "carrito"), así que se excluye de ItemPedido para no contar dos
    veces esa misma compra."""
    conteo: dict[str, int] = {}
    stmt_pedidos = (
        select(Pedido.producto_slug, func.sum(Pedido.cantidad))
        .where(Pedido.producto_slug != "carrito")
        .group_by(Pedido.producto_slug)
    )
    for slug, cantidad in db.execute(stmt_pedidos):
        conteo[slug] = conteo.get(slug, 0) + int(cantidad or 0)

    stmt_items = (
        select(ItemPedido.producto_slug, func.sum(ItemPedido.cantidad))
        .join(Pedido, ItemPedido.pedido_id == Pedido.id)
        .where(Pedido.producto_slug == "carrito")
        .group_by(ItemPedido.producto_slug)
    )
    for slug, cantidad in db.execute(stmt_items):
        conteo[slug] = conteo.get(slug, 0) + int(cantidad or 0)

    candidatos = [
        (slug, cantidad) for slug, cantidad in conteo.items() if slug in slugs_validos and cantidad > 0
    ]
    candidatos.sort(key=lambda par: par[1], reverse=True)
    return {slug for slug, _ in candidatos[:limite]}


@router.get("", response_model=list[ProductoResponse])
def listar(db: Session = Depends(get_db)) -> list[ProductoResponse]:
    productos = db.scalars(select(ProductoCatalogo).order_by(ProductoCatalogo.creado_en)).all()
    ahora = datetime.now(timezone.utc)
    populares = _top_populares(db, {p.slug for p in productos})
    return [ProductoResponse.from_model(p, ahora=ahora, es_popular=p.slug in populares) for p in productos]


# --- Categorías del catálogo (/admin/catalogo/categorias) ---
# Registradas antes de GET/{slug} para que "/catalogo/categorias" no sea
# interpretado como un slug de producto.


@router.get("/categorias", response_model=list[CategoriaCatalogoResponse])
def listar_categorias_publicas(db: Session = Depends(get_db)) -> list[CategoriaCatalogoResponse]:
    stmt = (
        select(CategoriaCatalogo)
        .where(CategoriaCatalogo.activa.is_(True))
        .order_by(CategoriaCatalogo.orden)
    )
    categorias = db.scalars(stmt).all()
    return [CategoriaCatalogoResponse.from_model(c) for c in categorias]


@router.get(
    "/categorias/admin",
    response_model=list[CategoriaCatalogoResponse],
    dependencies=[Depends(require_roles(*ROLES_CATEGORIAS))],
)
def listar_categorias_admin(db: Session = Depends(get_db)) -> list[CategoriaCatalogoResponse]:
    stmt = select(CategoriaCatalogo).order_by(CategoriaCatalogo.orden)
    categorias = db.scalars(stmt).all()
    return [CategoriaCatalogoResponse.from_model(c) for c in categorias]


@router.post(
    "/categorias",
    response_model=CategoriaCatalogoResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(*ROLES_CATEGORIAS))],
)
def crear_categoria(
    payload: CrearCategoriaCatalogoRequest, db: Session = Depends(get_db)
) -> CategoriaCatalogoResponse:
    base = _slugificar(payload.nombre)
    slug = base
    intento = 2
    while db.get(CategoriaCatalogo, slug) is not None:
        slug = f"{base}-{intento}"
        intento += 1

    stmt_max_orden = select(CategoriaCatalogo.orden).order_by(CategoriaCatalogo.orden.desc()).limit(1)
    maximo_orden = db.scalar(stmt_max_orden)
    categoria = CategoriaCatalogo(
        slug=slug,
        nombre=payload.nombre,
        descripcion=payload.descripcion,
        activa=payload.activa,
        orden=(maximo_orden if maximo_orden is not None else -1) + 1,
    )
    db.add(categoria)
    db.commit()
    db.refresh(categoria)
    return CategoriaCatalogoResponse.from_model(categoria)


@router.patch(
    "/categorias/orden",
    response_model=list[CategoriaCatalogoResponse],
    dependencies=[Depends(require_roles(*ROLES_CATEGORIAS))],
)
def reordenar_categorias(
    payload: ReordenarCategoriasCatalogoRequest, db: Session = Depends(get_db)
) -> list[CategoriaCatalogoResponse]:
    for item in payload.items:
        categoria = db.get(CategoriaCatalogo, item.slug)
        if categoria is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Categoría no encontrada")
        categoria.orden = item.orden
    db.commit()
    categorias = db.scalars(select(CategoriaCatalogo).order_by(CategoriaCatalogo.orden)).all()
    return [CategoriaCatalogoResponse.from_model(c) for c in categorias]


@router.put(
    "/categorias/{slug}",
    response_model=CategoriaCatalogoResponse,
    dependencies=[Depends(require_roles(*ROLES_CATEGORIAS))],
)
def actualizar_categoria(
    slug: str, payload: ActualizarCategoriaCatalogoRequest, db: Session = Depends(get_db)
) -> CategoriaCatalogoResponse:
    categoria = db.get(CategoriaCatalogo, slug)
    if categoria is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Categoría no encontrada")
    datos = payload.model_dump(exclude_unset=True)
    for campo, valor in datos.items():
        setattr(categoria, campo, valor)
    db.commit()
    db.refresh(categoria)
    return CategoriaCatalogoResponse.from_model(categoria)


@router.delete(
    "/categorias/{slug}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_roles(*ROLES_CATEGORIAS))],
)
def eliminar_categoria(slug: str, db: Session = Depends(get_db)) -> None:
    categoria = db.get(CategoriaCatalogo, slug)
    if categoria is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Categoría no encontrada")

    stmt_catalogo = select(ProductoCatalogo.slug).where(ProductoCatalogo.categoria_slug == slug).limit(1)
    stmt_tienda = select(ProductoTienda.id).where(ProductoTienda.categoria_slug == slug).limit(1)
    en_catalogo = db.scalar(stmt_catalogo)
    en_tienda = db.scalar(stmt_tienda)
    if en_catalogo is not None or en_tienda is not None:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "No puedes eliminar una categoría con productos asignados."
        )

    db.delete(categoria)
    db.commit()


@router.get("/{slug}", response_model=ProductoResponse)
def obtener(slug: str, db: Session = Depends(get_db)) -> ProductoResponse:
    producto = db.get(ProductoCatalogo, slug)
    if producto is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Producto no encontrado")
    return ProductoResponse.from_model(producto)


@router.get("/{slug}/preguntas", response_model=list[PreguntaProductoResponse])
def listar_preguntas_producto(slug: str, db: Session = Depends(get_db)) -> list[PreguntaProductoResponse]:
    """Público: preguntas visibles de un producto, respondidas primero
    (más reciente primero) y luego las pendientes de respuesta."""
    stmt = (
        select(PreguntaProducto, Cliente.nombre)
        .outerjoin(Cliente, Cliente.id == PreguntaProducto.cliente_id)
        .where(PreguntaProducto.producto_slug == slug)
        .where(PreguntaProducto.visible.is_(True))
        .order_by(PreguntaProducto.creado_en.desc())
    )
    filas = db.execute(stmt).all()
    respondidas = [f for f in filas if f[0].respuesta]
    pendientes = [f for f in filas if not f[0].respuesta]
    return [
        PreguntaProductoResponse.from_model(pregunta, nombre_cliente)
        for pregunta, nombre_cliente in (*respondidas, *pendientes)
    ]


@router.post(
    "/{slug}/preguntas", response_model=PreguntaProductoResponse, status_code=status.HTTP_201_CREATED
)
def crear_pregunta_producto(
    slug: str,
    payload: CrearPreguntaProductoRequest,
    request: Request,
    cliente: Cliente | None = Depends(get_current_cliente_opcional),
    db: Session = Depends(get_db),
) -> PreguntaProductoResponse:
    """Público, sin login: cualquiera puede preguntar. Si hay un cliente
    autenticado se guarda su id, si no se usa el nombre que escribió."""
    producto = db.get(ProductoCatalogo, slug)
    if producto is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Producto no encontrado")

    if cliente is None and not (payload.nombrePreguntador or "").strip():
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Ingresa tu nombre para preguntar.")

    preguntas_producto_limiter.consumir(client_ip(request))

    pregunta = PreguntaProducto(
        producto_slug=slug,
        cliente_id=cliente.id if cliente else None,
        nombre_preguntador=None if cliente else payload.nombrePreguntador.strip(),
        pregunta=payload.pregunta.strip(),
    )
    db.add(pregunta)
    db.commit()
    db.refresh(pregunta)
    return PreguntaProductoResponse.from_model(pregunta, cliente.nombre if cliente else None)


# --- Configurador en vivo de la ficha de producto (color + escala + acabado) ---

# Estimación de velocidad de impresión (gramos/hora) para calcular el tiempo
# estimado del configurador. Valor referencial genérico de las Bambu Lab A1
# del taller; a confirmar con datos reales de producción por material.
GRAMOS_POR_HORA_REFERENCIA = 12.0

# Sobrecosto de acabado como % aplicado sobre el costo ya calculado con
# overhead. Valores referenciales mientras no haya reglas de negocio propias.
ACABADO_SOBRECOSTO_PCT: dict[str, int] = {
    "Sin acabado": 0,
    "Lijado": 10,
    "Pintado": 25,
}


@router.get("/{slug}/opciones", response_model=OpcionesProductoResponse)
def obtener_opciones(slug: str, db: Session = Depends(get_db)) -> OpcionesProductoResponse:
    producto = db.get(ProductoCatalogo, slug)
    if producto is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Producto no encontrado")

    stmt = (
        select(ItemInventario)
        .where(ItemInventario.cantidad_gramos > 0)
        .order_by(ItemInventario.nombre)
    )
    items = db.scalars(stmt).all()
    colores = [
        OpcionColorConfigurador(id=str(i.id), nombre=i.color, colorHex=i.color_hex, material=i.material)
        for i in items
    ]
    return OpcionesProductoResponse(
        colores=colores,
        escalasPct=list(ESCALAS_CONFIGURADOR_PCT),
        acabados=list(ACABADOS_CONFIGURADOR),
        pesoBaseGramos=producto.peso_base_gramos,
    )


@router.post("/{slug}/precio-estimado", response_model=PrecioEstimadoResponse)
def estimar_precio(
    slug: str, payload: PrecioEstimadoRequest, db: Session = Depends(get_db)
) -> PrecioEstimadoResponse:
    producto = db.get(ProductoCatalogo, slug)
    if producto is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Producto no encontrado")

    if payload.acabado not in ACABADO_SOBRECOSTO_PCT:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Acabado no reconocido.")

    if producto.peso_base_gramos is None:
        return PrecioEstimadoResponse(precioEstimado=producto.precio_desde, tiempoEstimadoHoras=None)

    try:
        item_id = uuid.UUID(payload.colorFilamentoId)
    except ValueError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Color de filamento no encontrado.") from exc
    item = db.get(ItemInventario, item_id)
    if item is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Color de filamento no encontrado.")

    materiales, parametros = _asegurar_configuracion(db)
    precio_gramo = next((float(m.precio_gramo_clp) for m in materiales if m.material == item.material), 0.0)

    factor_escala = payload.escalaPct / 100
    peso_efectivo_gramos = producto.peso_base_gramos * (factor_escala**3)
    horas_estimadas = peso_efectivo_gramos / GRAMOS_POR_HORA_REFERENCIA

    costo_material = peso_efectivo_gramos * precio_gramo
    costo_maquina = horas_estimadas * float(parametros.costo_hora_maquina_clp)
    costo_electricidad = (
        horas_estimadas * float(parametros.potencia_maquina_kw) * float(parametros.costo_kwh_clp)
    )
    costo_con_overhead = (costo_material + costo_maquina + costo_electricidad) * (
        1 + float(parametros.overhead_pct) / 100
    )
    sobrecosto_pct = ACABADO_SOBRECOSTO_PCT[payload.acabado]
    precio_final = round(costo_con_overhead * (1 + sobrecosto_pct / 100))

    return PrecioEstimadoResponse(
        precioEstimado=precio_final,
        tiempoEstimadoHoras=round(horas_estimadas, 2),
    )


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
        peso_base_gramos=payload.pesoBaseGramos,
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
        "pesoBaseGramos": "peso_base_gramos",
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
    ahora = datetime.now(timezone.utc)
    populares = _top_populares(db, {p.id for p in productos})
    return [
        ProductoTiendaResponse.from_model(p, ahora=ahora, es_popular=p.id in populares) for p in productos
    ]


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
