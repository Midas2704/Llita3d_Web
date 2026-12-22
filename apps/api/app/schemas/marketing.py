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


class FaqItemResponse(BaseModel):
    id: str
    pregunta: str
    respuesta: str
    orden: int
    activo: bool
    creadoEn: datetime
    actualizadoEn: datetime

    @classmethod
    def from_model(cls, item) -> "FaqItemResponse":
        return cls(
            id=str(item.id),
            pregunta=item.pregunta,
            respuesta=item.respuesta,
            orden=item.orden,
            activo=item.activo,
            creadoEn=item.created_at,
            actualizadoEn=item.updated_at,
        )


class CrearFaqItemRequest(BaseModel):
    pregunta: str = Field(min_length=2, max_length=300)
    respuesta: str = Field(min_length=2, max_length=4000)


class ActualizarFaqItemRequest(BaseModel):
    pregunta: str | None = Field(default=None, min_length=2, max_length=300)
    respuesta: str | None = Field(default=None, min_length=2, max_length=4000)
    activo: bool | None = None


class ReordenarFaqRequest(BaseModel):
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
