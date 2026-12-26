from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

REDES_SOCIALES_PERMITIDAS = ("INSTAGRAM", "FACEBOOK", "TIKTOK", "TODAS")
ESTADOS_POST_RRSS_PERMITIDOS = ("BORRADOR", "PROGRAMADO", "PUBLICADO", "OMITIDO")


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


class MensajeBannerResponse(BaseModel):
    id: str
    texto: str
    icono: str
    activo: bool
    orden: int
    creadoEn: datetime
    actualizadoEn: datetime

    @classmethod
    def from_model(cls, mensaje) -> "MensajeBannerResponse":
        return cls(
            id=str(mensaje.id),
            texto=mensaje.texto,
            icono=mensaje.icono,
            activo=mensaje.activo,
            orden=mensaje.orden,
            creadoEn=mensaje.created_at,
            actualizadoEn=mensaje.updated_at,
        )


class CrearMensajeBannerRequest(BaseModel):
    texto: str = Field(min_length=2, max_length=200)
    icono: str = Field(default="", max_length=10)


class ActualizarMensajeBannerRequest(BaseModel):
    texto: str | None = Field(default=None, min_length=2, max_length=200)
    icono: str | None = Field(default=None, max_length=10)
    activo: bool | None = None


class ReordenarMensajesBannerRequest(BaseModel):
    items: list[OrdenItem]


class CampanaResponse(BaseModel):
    id: str
    nombre: str
    canal: str
    estado: str
    fechaInicio: str
    fechaFin: str | None
    clientesAlcanzados: int
    conversiones: int
    notas: str
    creadoEn: str

    @classmethod
    def from_model(cls, campana) -> "CampanaResponse":
        return cls(
            id=str(campana.id),
            nombre=campana.nombre,
            canal=campana.canal,
            estado=campana.estado,
            fechaInicio=campana.fecha_inicio.isoformat(),
            fechaFin=campana.fecha_fin.isoformat() if campana.fecha_fin else None,
            clientesAlcanzados=campana.clientes_alcanzados,
            conversiones=campana.conversiones,
            notas=campana.notas,
            creadoEn=campana.created_at.isoformat(),
        )


class CrearCampanaRequest(BaseModel):
    nombre: str = Field(min_length=2, max_length=200)
    canal: str
    fechaInicio: str
    fechaFin: str | None = None
    notas: str = ""


class ActualizarCampanaRequest(BaseModel):
    estado: str | None = None
    clientesAlcanzados: int | None = Field(default=None, ge=0)
    conversiones: int | None = Field(default=None, ge=0)
    notas: str | None = None


class CaptionPortafolioResponse(BaseModel):
    caption: str
    generadoConIA: bool


class PostRRSSResponse(BaseModel):
    id: str
    fechaProgramada: datetime
    redSocial: str
    texto: str
    fotoUrl: str | None
    estado: str
    creadoEn: datetime
    actualizadoEn: datetime

    @classmethod
    def from_model(cls, post) -> "PostRRSSResponse":
        return cls(
            id=str(post.id),
            fechaProgramada=post.fecha_programada,
            redSocial=post.red_social,
            texto=post.texto,
            fotoUrl=post.foto_url,
            estado=post.estado,
            creadoEn=post.created_at,
            actualizadoEn=post.updated_at,
        )


class CrearPostRRSSRequest(BaseModel):
    fechaProgramada: datetime
    redSocial: Literal["INSTAGRAM", "FACEBOOK", "TIKTOK", "TODAS"] = "TODAS"
    texto: str = Field(min_length=2, max_length=2000)
    fotoUrl: str | None = Field(default=None, max_length=500)
    estado: Literal["BORRADOR", "PROGRAMADO", "PUBLICADO", "OMITIDO"] = "BORRADOR"


class ActualizarPostRRSSRequest(BaseModel):
    fechaProgramada: datetime | None = None
    redSocial: Literal["INSTAGRAM", "FACEBOOK", "TIKTOK", "TODAS"] | None = None
    texto: str | None = Field(default=None, min_length=2, max_length=2000)
    fotoUrl: str | None = None
    estado: Literal["BORRADOR", "PROGRAMADO", "PUBLICADO", "OMITIDO"] | None = None
