from pydantic import BaseModel, Field


class EstadoTripoResponse(BaseModel):
    disponible: bool
    intentosRestantes: int


class GenerarModeloImagenRequest(BaseModel):
    imagenBase64: str = Field(min_length=1)


class GenerarModeloTextoRequest(BaseModel):
    prompt: str = Field(min_length=3, max_length=1000)


class ModeloTripoResponse(BaseModel):
    taskId: str
    modelUrl: str
    thumbnailUrl: str | None = None
    intentosRestantes: int
