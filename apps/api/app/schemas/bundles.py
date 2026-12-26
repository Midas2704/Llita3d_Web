from pydantic import BaseModel, Field


class BundleItemInput(BaseModel):
    """Referencia a un producto ya existente del catálogo o la tienda, para
    incluirlo dentro de un bundle. nombre/precio se toman del producto en el
    momento de crear/editar el bundle (no se mandan desde el cliente)."""

    productoTipo: str = Field(pattern="^(catalogo|tienda)$")
    productoId: str = Field(min_length=1, max_length=160)
    cantidad: int = Field(default=1, ge=1)


class BundleItemResponse(BaseModel):
    productoTipo: str
    productoId: str
    productoNombre: str
    precioUnitario: int
    cantidad: int

    @classmethod
    def from_model(cls, item) -> "BundleItemResponse":
        return cls(
            productoTipo=item.producto_tipo,
            productoId=item.producto_id,
            productoNombre=item.producto_nombre,
            precioUnitario=int(item.precio_unitario),
            cantidad=item.cantidad,
        )


class BundleResponse(BaseModel):
    id: str
    nombre: str
    descripcion: str
    imagen: str | None
    precio: int
    precioNormal: int
    ahorro: int
    estado: str
    stock: int
    visible: bool
    items: list[BundleItemResponse]
    creadoEn: str

    @classmethod
    def from_model(cls, bundle) -> "BundleResponse":
        precio_normal = sum(int(item.precio_unitario) * item.cantidad for item in bundle.items)
        return cls(
            id=bundle.id,
            nombre=bundle.nombre,
            descripcion=bundle.descripcion,
            imagen=bundle.imagen,
            precio=bundle.precio,
            precioNormal=precio_normal,
            ahorro=max(precio_normal - bundle.precio, 0),
            estado=bundle.estado,
            stock=bundle.stock,
            visible=bundle.visible,
            items=[BundleItemResponse.from_model(i) for i in bundle.items],
            creadoEn=bundle.creado_en.isoformat(),
        )


class CrearBundleRequest(BaseModel):
    nombre: str = Field(min_length=2, max_length=200)
    descripcion: str = ""
    imagen: str | None = None
    precio: int = Field(ge=0)
    estado: str = "DISPONIBLE"
    stock: int = Field(ge=0)
    visible: bool = True
    items: list[BundleItemInput] = Field(min_length=2)


class ActualizarBundleRequest(BaseModel):
    nombre: str | None = Field(default=None, min_length=2, max_length=200)
    descripcion: str | None = None
    imagen: str | None = None
    precio: int | None = Field(default=None, ge=0)
    estado: str | None = None
    stock: int | None = Field(default=None, ge=0)
    visible: bool | None = None
    items: list[BundleItemInput] | None = Field(default=None, min_length=2)
