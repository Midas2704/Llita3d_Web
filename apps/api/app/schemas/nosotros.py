from datetime import datetime

from pydantic import BaseModel, Field


class PaginaNosotrosResponse(BaseModel):
    intro: str
    mision: str
    porQueImpresion3d: str
    actualizadoEn: datetime

    @classmethod
    def from_model(cls, pagina) -> "PaginaNosotrosResponse":
        return cls(
            intro=pagina.intro,
            mision=pagina.mision,
            porQueImpresion3d=pagina.por_que_impresion_3d,
            actualizadoEn=pagina.updated_at,
        )


class ActualizarPaginaNosotrosRequest(BaseModel):
    intro: str | None = Field(default=None, min_length=1, max_length=4000)
    mision: str | None = Field(default=None, min_length=1, max_length=4000)
    porQueImpresion3d: str | None = Field(default=None, min_length=1, max_length=4000)


class MiembroEquipoResponse(BaseModel):
    id: str
    nombre: str
    cargo: str
    descripcion: str
    fotoUrl: str | None
    orden: int
    visible: bool
    creadoEn: datetime
    actualizadoEn: datetime

    @classmethod
    def from_model(cls, miembro) -> "MiembroEquipoResponse":
        return cls(
            id=str(miembro.id),
            nombre=miembro.nombre,
            cargo=miembro.cargo,
            descripcion=miembro.descripcion,
            fotoUrl=miembro.foto_url,
            orden=miembro.orden,
            visible=miembro.visible,
            creadoEn=miembro.created_at,
            actualizadoEn=miembro.updated_at,
        )


class ActualizarMiembroEquipoRequest(BaseModel):
    nombre: str | None = Field(default=None, min_length=1, max_length=120)
    cargo: str | None = Field(default=None, max_length=120)
    descripcion: str | None = Field(default=None, max_length=2000)
    visible: bool | None = None


class OrdenMiembroItem(BaseModel):
    id: str
    orden: int


class ReordenarMiembrosRequest(BaseModel):
    items: list[OrdenMiembroItem]
