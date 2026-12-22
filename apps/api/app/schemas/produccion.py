from pydantic import BaseModel, Field

from app.models.produccion import MaterialImpresion


class EventoOrdenTallerOut(BaseModel):
    estado: str
    fecha: str
    nota: str | None = None


class OrdenTallerResponse(BaseModel):
    id: str
    pedidoId: str | None
    pedidoReferencia: str | None
    productoNombre: str
    cantidad: int
    estado: str
    impresora: str | None
    materialUsado: str | None
    gramosUsados: float | None
    fechaEntregaEstimada: str | None
    tiempoEstimadoHoras: float | None
    horaInicioImpresion: str | None
    prioridad: int | None
    creadoEn: str
    historial: list[EventoOrdenTallerOut]

    @classmethod
    def from_model(cls, orden) -> "OrdenTallerResponse":
        return cls(
            id=str(orden.id),
            pedidoId=str(orden.pedido_id) if orden.pedido_id else None,
            pedidoReferencia=orden.pedido_referencia,
            productoNombre=orden.producto_nombre,
            cantidad=orden.cantidad,
            estado=orden.estado,
            impresora=orden.impresora,
            materialUsado=orden.material_usado,
            gramosUsados=float(orden.gramos_usados) if orden.gramos_usados is not None else None,
            fechaEntregaEstimada=orden.fecha_entrega_estimada.isoformat()
            if orden.fecha_entrega_estimada
            else None,
            tiempoEstimadoHoras=float(orden.tiempo_estimado_horas)
            if orden.tiempo_estimado_horas is not None
            else None,
            horaInicioImpresion=(
                orden.hora_inicio_impresion.isoformat() if orden.hora_inicio_impresion else None
            ),
            prioridad=orden.prioridad,
            creadoEn=orden.created_at.isoformat(),
            historial=[EventoOrdenTallerOut(**evento) for evento in orden.historial],
        )


class CrearOrdenTallerRequest(BaseModel):
    pedidoId: str | None = None
    pedidoReferencia: str | None = None
    productoNombre: str = Field(min_length=1, max_length=200)
    cantidad: int = Field(ge=1)
    fechaEntregaEstimada: str | None = None
    tiempoEstimadoHoras: float | None = None


class ActualizarOrdenTallerRequest(BaseModel):
    estado: str | None = None
    impresora: str | None = None
    materialUsado: str | None = None
    gramosUsados: float | None = None
    fechaEntregaEstimada: str | None = None
    tiempoEstimadoHoras: float | None = None
    nota: str | None = None


class MoverOrdenColaRequest(BaseModel):
    direccion: str = Field(pattern="^(arriba|abajo)$")


class ItemInventarioResponse(BaseModel):
    id: str
    nombre: str
    color: str
    colorHex: str
    marca: str
    material: MaterialImpresion
    cantidadGramos: float
    stockMinimoGramos: float
    actualizadoEn: str

    @classmethod
    def from_model(cls, item) -> "ItemInventarioResponse":
        return cls(
            id=str(item.id),
            nombre=item.nombre,
            color=item.color,
            colorHex=item.color_hex,
            marca=item.marca,
            material=item.material,
            cantidadGramos=float(item.cantidad_gramos),
            stockMinimoGramos=float(item.stock_minimo_gramos),
            actualizadoEn=item.actualizado_en.isoformat(),
        )


class ColorInventarioPublicoResponse(BaseModel):
    # Versión pública y reducida de ItemInventarioResponse: solo lo necesario
    # para mostrar la paleta de colores disponibles (sin stock exacto ni ids
    # internos de stock mínimo). Usada en /materiales y el selector de color
    # preferido de /cotizar.
    id: str
    color: str
    colorHex: str
    marca: str
    material: MaterialImpresion
    disponible: bool

    @classmethod
    def from_model(cls, item) -> "ColorInventarioPublicoResponse":
        return cls(
            id=str(item.id),
            color=item.color,
            colorHex=item.color_hex,
            marca=item.marca,
            material=item.material,
            disponible=float(item.cantidad_gramos) > 0,
        )


class CrearItemInventarioRequest(BaseModel):
    nombre: str = Field(min_length=1, max_length=120)
    color: str = Field(min_length=1, max_length=60)
    colorHex: str = Field(min_length=4, max_length=7)
    marca: str = Field(min_length=1, max_length=80)
    material: MaterialImpresion
    cantidadGramos: float = Field(ge=0)
    stockMinimoGramos: float = Field(ge=0)


class AjustarStockInventarioRequest(BaseModel):
    deltaGramos: float


class MaterialPrecioItem(BaseModel):
    material: MaterialImpresion
    precioGramoClp: float = Field(ge=0)


class ParametrosCalculadoraOut(BaseModel):
    costoHoraMaquinaClp: float = Field(ge=0)
    costoKwhClp: float = Field(ge=0)
    potenciaMaquinaKw: float = Field(ge=0)
    overheadPct: float = Field(ge=0)


class ConfiguracionCalculadoraResponse(BaseModel):
    materiales: list[MaterialPrecioItem]
    parametros: ParametrosCalculadoraOut


class ActualizarConfiguracionCalculadoraRequest(BaseModel):
    materiales: list[MaterialPrecioItem] = Field(min_length=1)
    parametros: ParametrosCalculadoraOut
