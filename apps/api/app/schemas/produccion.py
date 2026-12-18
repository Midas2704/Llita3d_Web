from pydantic import BaseModel, Field

from app.models.produccion import MaterialImpresion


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
