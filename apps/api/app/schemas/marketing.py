from datetime import datetime

from pydantic import BaseModel, Field


class TrabajoPortafolioResponse(BaseModel):
    id: str
    titulo: str
    descripcion: str
    categoria: str
    imagenUrl: str
    orden: int
    visible: bool
    creadoEn: datetime
    actualizadoEn: datetime

    @classmethod
    def from_model(cls, trabajo) -> "TrabajoPortafolioResponse":
        return cls(
            id=str(trabajo.id),
            titulo=trabajo.titulo,
            descripcion=trabajo.descripcion,
            categoria=trabajo.categoria,
            imagenUrl=trabajo.imagen_url,
            orden=trabajo.orden,
            visible=trabajo.visible,
            creadoEn=trabajo.created_at,
            actualizadoEn=trabajo.updated_at,
        )


class ActualizarTrabajoPortafolioRequest(BaseModel):
    titulo: str | None = Field(default=None, min_length=2, max_length=200)
    descripcion: str | None = Field(default=None, max_length=2000)
    categoria: str | None = Field(default=None, min_length=1, max_length=80)
    visible: bool | None = None


class OrdenItem(BaseModel):
    id: str
    orden: int


class ReordenarPortafolioRequest(BaseModel):
    items: list[OrdenItem]
