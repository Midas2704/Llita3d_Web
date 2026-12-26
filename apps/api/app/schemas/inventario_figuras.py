from pydantic import BaseModel, Field

from app.models.produccion import TipoMovimientoStockFigura


class MovimientoStockFiguraResponse(BaseModel):
    id: str
    tipo: TipoMovimientoStockFigura
    cantidad: int
    motivo: str
    pedidoId: str | None
    creadoEn: str

    @classmethod
    def from_model(cls, movimiento) -> "MovimientoStockFiguraResponse":
        return cls(
            id=str(movimiento.id),
            tipo=movimiento.tipo,
            cantidad=movimiento.cantidad,
            motivo=movimiento.motivo,
            pedidoId=str(movimiento.pedido_id) if movimiento.pedido_id else None,
            creadoEn=movimiento.creado_en.isoformat(),
        )


class StockFiguraResponse(BaseModel):
    id: str
    nombre: str
    descripcion: str
    categoria: str
    material: str
    color: str
    cantidadDisponible: int
    cantidadEnProceso: int
    cantidadDanada: int
    costoUnitario: float | None
    fotoUrl: str | None
    notas: str
    activo: bool
    creadoEn: str
    actualizadoEn: str

    @classmethod
    def from_model(cls, figura) -> "StockFiguraResponse":
        return cls(
            id=str(figura.id),
            nombre=figura.nombre,
            descripcion=figura.descripcion,
            categoria=figura.categoria,
            material=figura.material,
            color=figura.color,
            cantidadDisponible=figura.cantidad_disponible,
            cantidadEnProceso=figura.cantidad_en_proceso,
            cantidadDanada=figura.cantidad_danada,
            costoUnitario=float(figura.costo_unitario) if figura.costo_unitario is not None else None,
            fotoUrl=figura.foto_url,
            notas=figura.notas,
            activo=figura.activo,
            creadoEn=figura.creado_en.isoformat(),
            actualizadoEn=figura.actualizado_en.isoformat(),
        )


class CrearStockFiguraRequest(BaseModel):
    nombre: str = Field(min_length=1, max_length=120)
    descripcion: str = Field(default="", max_length=500)
    categoria: str = Field(default="", max_length=80)
    material: str = Field(default="PLA", max_length=20)
    color: str = Field(default="", max_length=60)
    cantidadDisponible: int = Field(default=0, ge=0)
    cantidadEnProceso: int = Field(default=0, ge=0)
    cantidadDanada: int = Field(default=0, ge=0)
    costoUnitario: float | None = Field(default=None, ge=0)
    notas: str = Field(default="", max_length=1000)


class ActualizarStockFiguraRequest(BaseModel):
    nombre: str | None = Field(default=None, min_length=1, max_length=120)
    descripcion: str | None = Field(default=None, max_length=500)
    categoria: str | None = Field(default=None, max_length=80)
    material: str | None = Field(default=None, max_length=20)
    color: str | None = Field(default=None, max_length=60)
    costoUnitario: float | None = Field(default=None, ge=0)
    notas: str | None = Field(default=None, max_length=1000)
    activo: bool | None = None


class RegistrarMovimientoStockFiguraRequest(BaseModel):
    tipo: TipoMovimientoStockFigura
    cantidad: int = Field(gt=0)
    motivo: str = Field(default="", max_length=300)
    pedidoId: str | None = None
