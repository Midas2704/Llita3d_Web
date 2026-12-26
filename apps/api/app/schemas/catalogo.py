from datetime import datetime, timezone

from pydantic import BaseModel, Field

from app.models.produccion import MaterialImpresion

DIAS_PRODUCTO_NUEVO = 30
STOCK_BAJO_UMBRAL = 3


def _es_nuevo(creado_en: datetime, ahora: datetime) -> bool:
    return (ahora - creado_en).days < DIAS_PRODUCTO_NUEVO


class CategoriaCatalogoResponse(BaseModel):
    slug: str
    nombre: str
    descripcion: str
    orden: int
    activa: bool

    @classmethod
    def from_model(cls, categoria) -> "CategoriaCatalogoResponse":
        return cls(
            slug=categoria.slug,
            nombre=categoria.nombre,
            descripcion=categoria.descripcion,
            orden=categoria.orden,
            activa=categoria.activa,
        )


class CrearCategoriaCatalogoRequest(BaseModel):
    nombre: str = Field(min_length=2, max_length=100)
    descripcion: str = Field(default="", max_length=2000)
    activa: bool = True


class ActualizarCategoriaCatalogoRequest(BaseModel):
    nombre: str | None = Field(default=None, min_length=2, max_length=100)
    descripcion: str | None = Field(default=None, max_length=2000)
    activa: bool | None = None


class OrdenCategoriaCatalogoItem(BaseModel):
    slug: str
    orden: int


class ReordenarCategoriasCatalogoRequest(BaseModel):
    items: list[OrdenCategoriaCatalogoItem]


class ProductoResponse(BaseModel):
    slug: str
    nombre: str
    categoriaSlug: str
    descripcion: str
    especificaciones: list[str]
    personalizacion: list[str]
    colores: list[str]
    precioDesde: int
    precioOriginal: int | None = None
    descuentoPct: int | None = None
    descuentoVolumen: str
    plazoEstimado: str
    pesoBaseGramos: int | None = None
    imagenes: list[str]
    destacado: bool
    visible: bool
    esNuevo: bool
    esPopular: bool

    @classmethod
    def from_model(
        cls, producto, *, ahora: datetime | None = None, es_popular: bool = False
    ) -> "ProductoResponse":
        ahora = ahora or datetime.now(timezone.utc)
        return cls(
            slug=producto.slug,
            nombre=producto.nombre,
            categoriaSlug=producto.categoria_slug,
            descripcion=producto.descripcion,
            especificaciones=producto.especificaciones,
            personalizacion=producto.personalizacion,
            colores=producto.colores,
            precioDesde=producto.precio_desde,
            precioOriginal=int(producto.precio_original) if producto.precio_original is not None else None,
            descuentoPct=producto.descuento_pct,
            descuentoVolumen=producto.descuento_volumen,
            plazoEstimado=producto.plazo_estimado,
            pesoBaseGramos=producto.peso_base_gramos,
            imagenes=producto.imagenes,
            destacado=producto.destacado,
            visible=producto.visible,
            esNuevo=_es_nuevo(producto.creado_en, ahora),
            esPopular=es_popular,
        )


class CrearProductoRequest(BaseModel):
    slug: str | None = Field(default=None, max_length=160)
    nombre: str = Field(min_length=2, max_length=200)
    categoriaSlug: str = Field(min_length=1, max_length=80)
    descripcion: str = ""
    especificaciones: list[str] = Field(default_factory=list)
    personalizacion: list[str] = Field(default_factory=list)
    colores: list[str] = Field(default_factory=list)
    precioDesde: int = Field(ge=0)
    precioOriginal: int | None = Field(default=None, ge=0)
    descuentoPct: int | None = Field(default=None, ge=0, le=100)
    descuentoVolumen: str = ""
    plazoEstimado: str = ""
    pesoBaseGramos: int | None = Field(default=None, ge=0)
    imagenes: list[str] = Field(default_factory=list)
    destacado: bool = False
    visible: bool = True


class ActualizarProductoRequest(BaseModel):
    nombre: str | None = Field(default=None, min_length=2, max_length=200)
    categoriaSlug: str | None = Field(default=None, min_length=1, max_length=80)
    descripcion: str | None = None
    especificaciones: list[str] | None = None
    personalizacion: list[str] | None = None
    colores: list[str] | None = None
    precioDesde: int | None = Field(default=None, ge=0)
    precioOriginal: int | None = Field(default=None, ge=0)
    descuentoPct: int | None = Field(default=None, ge=0, le=100)
    descuentoVolumen: str | None = None
    plazoEstimado: str | None = None
    pesoBaseGramos: int | None = Field(default=None, ge=0)
    imagenes: list[str] | None = None
    destacado: bool | None = None
    visible: bool | None = None


class ProductoTiendaResponse(BaseModel):
    id: str
    nombre: str
    descripcion: str
    categoriaSlug: str
    precio: int
    precioOriginal: int | None = None
    descuentoPct: int | None = None
    estado: str
    stock: int
    imagen: str | None
    visible: bool
    creadoEn: str
    esNuevo: bool
    esPopular: bool
    stockBajo: bool

    @classmethod
    def from_model(
        cls, producto, *, ahora: datetime | None = None, es_popular: bool = False
    ) -> "ProductoTiendaResponse":
        ahora = ahora or datetime.now(timezone.utc)
        return cls(
            id=producto.id,
            nombre=producto.nombre,
            descripcion=producto.descripcion,
            categoriaSlug=producto.categoria_slug,
            precio=producto.precio,
            precioOriginal=int(producto.precio_original) if producto.precio_original is not None else None,
            descuentoPct=producto.descuento_pct,
            estado=producto.estado,
            stock=producto.stock,
            imagen=producto.imagen,
            visible=producto.visible,
            creadoEn=producto.creado_en.isoformat(),
            esNuevo=_es_nuevo(producto.creado_en, ahora),
            esPopular=es_popular,
            stockBajo=producto.stock <= STOCK_BAJO_UMBRAL,
        )


class CrearProductoTiendaRequest(BaseModel):
    nombre: str = Field(min_length=2, max_length=200)
    descripcion: str = ""
    categoriaSlug: str = Field(min_length=1, max_length=80)
    precio: int = Field(ge=0)
    precioOriginal: int | None = Field(default=None, ge=0)
    descuentoPct: int | None = Field(default=None, ge=0, le=100)
    estado: str = "DISPONIBLE"
    stock: int = Field(ge=0)
    imagen: str | None = None
    visible: bool = True


class ActualizarProductoTiendaRequest(BaseModel):
    nombre: str | None = Field(default=None, min_length=2, max_length=200)
    descripcion: str | None = None
    categoriaSlug: str | None = Field(default=None, min_length=1, max_length=80)
    precio: int | None = Field(default=None, ge=0)
    precioOriginal: int | None = Field(default=None, ge=0)
    descuentoPct: int | None = Field(default=None, ge=0, le=100)
    estado: str | None = None
    stock: int | None = Field(default=None, ge=0)
    imagen: str | None = None
    visible: bool | None = None


class PreguntaProductoResponse(BaseModel):
    id: str
    productoSlug: str
    nombrePreguntador: str
    pregunta: str
    respuesta: str | None = None
    creadoEn: str
    respondidoEn: str | None = None
    visible: bool = True

    @classmethod
    def from_model(cls, pregunta, nombre_cliente: str | None = None) -> "PreguntaProductoResponse":
        nombre = nombre_cliente or pregunta.nombre_preguntador or "Cliente"
        return cls(
            id=str(pregunta.id),
            productoSlug=pregunta.producto_slug,
            nombrePreguntador=nombre,
            pregunta=pregunta.pregunta,
            respuesta=pregunta.respuesta,
            creadoEn=pregunta.creado_en.isoformat(),
            respondidoEn=pregunta.respondido_en.isoformat() if pregunta.respondido_en else None,
            visible=pregunta.visible,
        )


class PreguntaProductoAdminResponse(PreguntaProductoResponse):
    productoNombre: str
    respondidoPorNombre: str | None = None

    @classmethod
    def from_model_admin(
        cls, pregunta, producto_nombre: str, nombre_cliente: str | None, respondido_por_nombre: str | None
    ) -> "PreguntaProductoAdminResponse":
        base = PreguntaProductoResponse.from_model(pregunta, nombre_cliente)
        return cls(
            **base.model_dump(), productoNombre=producto_nombre, respondidoPorNombre=respondido_por_nombre
        )


class CrearPreguntaProductoRequest(BaseModel):
    nombrePreguntador: str | None = Field(default=None, max_length=120)
    pregunta: str = Field(min_length=5, max_length=1000)


class ActualizarPreguntaProductoRequest(BaseModel):
    """PATCH admin: responder (respuesta) y/u ocultar/mostrar (visible), en
    el mismo endpoint porque /admin/preguntas los hace desde el mismo form."""

    respuesta: str | None = Field(default=None, min_length=1, max_length=2000)
    visible: bool | None = None


# --- Configurador en vivo (/producto/[slug]): color + escala + acabado ---

ESCALAS_CONFIGURADOR_PCT: tuple[int, ...] = (75, 100, 125, 150)
ACABADOS_CONFIGURADOR: tuple[str, ...] = ("Sin acabado", "Lijado", "Pintado")


class OpcionColorConfigurador(BaseModel):
    id: str
    nombre: str
    colorHex: str
    material: MaterialImpresion


class OpcionesProductoResponse(BaseModel):
    colores: list[OpcionColorConfigurador]
    escalasPct: list[int]
    acabados: list[str]
    pesoBaseGramos: int | None


class PrecioEstimadoRequest(BaseModel):
    colorFilamentoId: str
    escalaPct: int = Field(ge=1, le=1000)
    acabado: str


class PrecioEstimadoResponse(BaseModel):
    precioEstimado: int
    tiempoEstimadoHoras: float | None
