from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field

TipoEvento = Literal["PASADO", "PROXIMO"]


class FotoGaleriaResponse(BaseModel):
    url: str
    caption: str = ""


class EventoResponse(BaseModel):
    id: str
    titulo: str
    descripcion: str
    tipo: str
    fechaInicio: date
    fechaFin: date | None
    lugar: str
    fotoPortadaUrl: str | None
    galeria: list[FotoGaleriaResponse]
    videoUrl: str | None
    destacado: bool
    visible: bool
    orden: int
    creadoEn: datetime
    actualizadoEn: datetime

    @classmethod
    def from_model(cls, evento) -> "EventoResponse":
        return cls(
            id=str(evento.id),
            titulo=evento.titulo,
            descripcion=evento.descripcion,
            tipo=evento.tipo,
            fechaInicio=evento.fecha_inicio,
            fechaFin=evento.fecha_fin,
            lugar=evento.lugar,
            fotoPortadaUrl=evento.foto_portada_url,
            galeria=[FotoGaleriaResponse(**foto) for foto in (evento.galeria or [])],
            videoUrl=evento.video_url,
            destacado=evento.destacado,
            visible=evento.visible,
            orden=evento.orden,
            creadoEn=evento.created_at,
            actualizadoEn=evento.updated_at,
        )


class CrearEventoRequest(BaseModel):
    titulo: str = Field(min_length=2, max_length=200)
    descripcion: str = Field(default="", max_length=4000)
    tipo: TipoEvento
    fechaInicio: date
    fechaFin: date | None = None
    lugar: str = Field(default="", max_length=200)
    videoUrl: str | None = Field(default=None, max_length=500)
    destacado: bool = False
    visible: bool = True


class ActualizarEventoRequest(BaseModel):
    titulo: str | None = Field(default=None, min_length=2, max_length=200)
    descripcion: str | None = Field(default=None, max_length=4000)
    tipo: TipoEvento | None = None
    fechaInicio: date | None = None
    fechaFin: date | None = None
    lugar: str | None = Field(default=None, max_length=200)
    videoUrl: str | None = Field(default=None, max_length=500)
    destacado: bool | None = None
    visible: bool | None = None


class OrdenEventoItem(BaseModel):
    id: str
    orden: int


class ReordenarEventosRequest(BaseModel):
    items: list[OrdenEventoItem]


class ActualizarCaptionGaleriaRequest(BaseModel):
    caption: str = Field(default="", max_length=300)
