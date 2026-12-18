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
