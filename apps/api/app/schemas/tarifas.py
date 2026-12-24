from datetime import date
from typing import Literal

from pydantic import BaseModel, Field, model_validator


class TarifaBaseResponse(BaseModel):
    id: str
    categoria: str
    descripcion: str
    precioMin: float
    precioMax: float
    cantidadMin: int | None
    cantidadMax: int | None
    unidad: str
    condicion: str
    activa: bool
    orden: int
    creadaEn: str
    actualizadaEn: str

    @classmethod
    def from_model(cls, tarifa) -> "TarifaBaseResponse":
        return cls(
            id=str(tarifa.id),
            categoria=tarifa.categoria,
            descripcion=tarifa.descripcion,
            precioMin=float(tarifa.precio_min),
            precioMax=float(tarifa.precio_max),
            cantidadMin=tarifa.cantidad_min,
            cantidadMax=tarifa.cantidad_max,
            unidad=tarifa.unidad,
            condicion=tarifa.condicion,
            activa=tarifa.activa,
            orden=tarifa.orden,
            creadaEn=tarifa.created_at.isoformat(),
            actualizadaEn=tarifa.updated_at.isoformat(),
        )


def _validar_rangos(
    precio_min: float, precio_max: float, cantidad_min: int | None, cantidad_max: int | None
) -> None:
    if precio_max < precio_min:
        raise ValueError("precioMax no puede ser menor que precioMin")
    if cantidad_min is not None and cantidad_max is not None and cantidad_max < cantidad_min:
        raise ValueError("cantidadMax no puede ser menor que cantidadMin")


class CrearTarifaBaseRequest(BaseModel):
    categoria: str = Field(min_length=1, max_length=80)
    descripcion: str = Field(default="", max_length=2000)
    precioMin: float = Field(ge=0)
    precioMax: float = Field(ge=0)
    cantidadMin: int | None = Field(default=None, ge=0)
    cantidadMax: int | None = Field(default=None, ge=0)
    unidad: str = Field(min_length=1, max_length=40)
    condicion: str = Field(default="", max_length=2000)
    activa: bool = True

    @model_validator(mode="after")
    def _validar(self) -> "CrearTarifaBaseRequest":
        _validar_rangos(self.precioMin, self.precioMax, self.cantidadMin, self.cantidadMax)
        return self


class ActualizarTarifaBaseRequest(BaseModel):
    categoria: str | None = Field(default=None, min_length=1, max_length=80)
    descripcion: str | None = Field(default=None, max_length=2000)
    precioMin: float | None = Field(default=None, ge=0)
    precioMax: float | None = Field(default=None, ge=0)
    cantidadMin: int | None = Field(default=None, ge=0)
    cantidadMax: int | None = Field(default=None, ge=0)
    unidad: str | None = Field(default=None, min_length=1, max_length=40)
    condicion: str | None = Field(default=None, max_length=2000)
    activa: bool | None = None


class OrdenTarifaItem(BaseModel):
    id: str
    orden: int


class ReordenarTarifasRequest(BaseModel):
    items: list[OrdenTarifaItem]


class TarifaDinamicaResponse(BaseModel):
    id: str
    nombre: str
    tipo: str
    activo: bool
    recargoPct: float
    diasMaximo: int | None
    piezasMinimo: int | None
    fechaInicio: str | None
    fechaFin: str | None
    aplicaATienda: bool
    aplicaACotizador: bool
    creadaEn: str
    actualizadaEn: str

    @classmethod
    def from_model(cls, tarifa) -> "TarifaDinamicaResponse":
        return cls(
            id=str(tarifa.id),
            nombre=tarifa.nombre,
            tipo=tarifa.tipo.value,
            activo=tarifa.activo,
            recargoPct=float(tarifa.recargo_pct),
            diasMaximo=tarifa.dias_maximo,
            piezasMinimo=tarifa.piezas_minimo,
            fechaInicio=tarifa.fecha_inicio.isoformat() if tarifa.fecha_inicio else None,
            fechaFin=tarifa.fecha_fin.isoformat() if tarifa.fecha_fin else None,
            aplicaATienda=tarifa.aplica_a_tienda,
            aplicaACotizador=tarifa.aplica_a_cotizador,
            creadaEn=tarifa.created_at.isoformat(),
            actualizadaEn=tarifa.updated_at.isoformat(),
        )


def _validar_tarifa_dinamica(
    tipo: str,
    dias_maximo: int | None,
    piezas_minimo: int | None,
    fecha_inicio,
    fecha_fin,
) -> None:
    if tipo == "PLAZO_ENTREGA" and dias_maximo is None:
        raise ValueError("diasMaximo es obligatorio para el tipo PLAZO_ENTREGA")
    if tipo == "CAPACIDAD_SEMANA" and piezas_minimo is None:
        raise ValueError("piezasMinimo es obligatorio para el tipo CAPACIDAD_SEMANA")
    if tipo == "FECHA_FESTIVA":
        if fecha_inicio is None or fecha_fin is None:
            raise ValueError("fechaInicio y fechaFin son obligatorios para el tipo FECHA_FESTIVA")
        if fecha_fin < fecha_inicio:
            raise ValueError("fechaFin no puede ser anterior a fechaInicio")


class CrearTarifaDinamicaRequest(BaseModel):
    nombre: str = Field(min_length=1, max_length=120)
    tipo: Literal["PLAZO_ENTREGA", "CAPACIDAD_SEMANA", "FECHA_FESTIVA"]
    activo: bool = True
    recargoPct: float = Field(ge=0, le=500)
    diasMaximo: int | None = Field(default=None, ge=0)
    piezasMinimo: int | None = Field(default=None, ge=0)
    fechaInicio: date | None = None
    fechaFin: date | None = None
    aplicaATienda: bool = True
    aplicaACotizador: bool = True

    @model_validator(mode="after")
    def _validar(self) -> "CrearTarifaDinamicaRequest":
        _validar_tarifa_dinamica(
            self.tipo, self.diasMaximo, self.piezasMinimo, self.fechaInicio, self.fechaFin
        )
        return self


class ActualizarTarifaDinamicaRequest(BaseModel):
    nombre: str | None = Field(default=None, min_length=1, max_length=120)
    activo: bool | None = None
    recargoPct: float | None = Field(default=None, ge=0, le=500)
    diasMaximo: int | None = Field(default=None, ge=0)
    piezasMinimo: int | None = Field(default=None, ge=0)
    fechaInicio: date | None = None
    fechaFin: date | None = None
    aplicaATienda: bool | None = None
    aplicaACotizador: bool | None = None


class CalcularRecargoRequest(BaseModel):
    tipoPedido: Literal["tienda", "cotizador"]
    fechaEntregaDeseada: date | None = None
    cantidadPiezas: int = Field(default=1, ge=1)
    tipoProducto: str | None = Field(default=None, max_length=120)


class RazonRecargoResponse(BaseModel):
    nombre: str
    recargoPct: float


class CalcularRecargoResponse(BaseModel):
    recargoPct: float
    razon: str | None
    razones: list[RazonRecargoResponse]
