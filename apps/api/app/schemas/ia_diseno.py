from pydantic import BaseModel, Field


class EstadoIADisenoResponse(BaseModel):
    disponible: bool
    intentosRestantes: int


class CrearDisenoIARequest(BaseModel):
    descripcion: str = Field(min_length=3, max_length=1000)
    colores: str | None = Field(default=None, max_length=200)
    logoBase64: str | None = Field(default=None)


class TransformarImagenIARequest(BaseModel):
    imagenBase64: str = Field(min_length=1)


class DisenoIAResponse(BaseModel):
    imagenBase64: str
    intentosRestantes: int
