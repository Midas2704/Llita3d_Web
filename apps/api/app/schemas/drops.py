from datetime import datetime

from pydantic import BaseModel, Field


class DropResponse(BaseModel):
    id: str
    titulo: str
    descripcion: str
    fotoUrl: str | None
    precio: int
    unidadesDisponibles: int
    unidadesVendidas: int
    fechaLanzamiento: datetime
    activo: bool
    productoTiendaId: str | None
    creadoEn: datetime
    actualizadoEn: datetime

    @classmethod
    def from_model(cls, drop) -> "DropResponse":
        return cls(
            id=str(drop.id),
            titulo=drop.titulo,
            descripcion=drop.descripcion,
            fotoUrl=drop.foto_url,
            precio=drop.precio,
            unidadesDisponibles=drop.unidades_disponibles,
            unidadesVendidas=drop.unidades_vendidas,
            fechaLanzamiento=drop.fecha_lanzamiento,
            activo=drop.activo,
            productoTiendaId=drop.producto_tienda_id,
            creadoEn=drop.creado_en,
            actualizadoEn=drop.actualizado_en,
        )


class CrearDropRequest(BaseModel):
    titulo: str = Field(min_length=2, max_length=200)
    descripcion: str = Field(default="", max_length=2000)
    fotoUrl: str | None = Field(default=None, max_length=500)
    precio: int = Field(ge=0)
    unidadesDisponibles: int = Field(ge=0)
    fechaLanzamiento: datetime
    activo: bool = False
    productoTiendaId: str | None = None


class ActualizarDropRequest(BaseModel):
    titulo: str | None = Field(default=None, min_length=2, max_length=200)
    descripcion: str | None = Field(default=None, max_length=2000)
    fotoUrl: str | None = Field(default=None, max_length=500)
    precio: int | None = Field(default=None, ge=0)
    unidadesDisponibles: int | None = Field(default=None, ge=0)
    fechaLanzamiento: datetime | None = None
    activo: bool | None = None
    productoTiendaId: str | None = None


class ComprarDropRequest(BaseModel):
    cantidad: int = Field(default=1, ge=1, le=20)
