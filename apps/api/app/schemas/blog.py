from datetime import datetime

from pydantic import BaseModel, Field


class ArticuloBlogResponse(BaseModel):
    id: str
    titulo: str
    slug: str
    resumen: str
    contenido: str
    imagenDestacada: str
    publicado: bool
    orden: int
    creadoEn: datetime
    actualizadoEn: datetime

    @classmethod
    def from_model(cls, articulo) -> "ArticuloBlogResponse":
        return cls(
            id=str(articulo.id),
            titulo=articulo.titulo,
            slug=articulo.slug,
            resumen=articulo.resumen,
            contenido=articulo.contenido,
            imagenDestacada=articulo.imagen_destacada,
            publicado=articulo.publicado,
            orden=articulo.orden,
            creadoEn=articulo.created_at,
            actualizadoEn=articulo.updated_at,
        )


class ArticuloBlogResumenResponse(BaseModel):
    id: str
    titulo: str
    slug: str
    resumen: str
    imagenDestacada: str
    publicado: bool
    creadoEn: datetime

    @classmethod
    def from_model(cls, articulo) -> "ArticuloBlogResumenResponse":
        return cls(
            id=str(articulo.id),
            titulo=articulo.titulo,
            slug=articulo.slug,
            resumen=articulo.resumen,
            imagenDestacada=articulo.imagen_destacada,
            publicado=articulo.publicado,
            creadoEn=articulo.created_at,
        )


class CrearArticuloBlogRequest(BaseModel):
    titulo: str = Field(min_length=1, max_length=200)
    slug: str = Field(min_length=1, max_length=200)
    resumen: str = Field(default="", max_length=300)
    contenido: str = Field(default="")
    imagenDestacada: str = Field(default="")
    publicado: bool = False


class ActualizarArticuloBlogRequest(BaseModel):
    titulo: str = Field(min_length=1, max_length=200)
    slug: str = Field(min_length=1, max_length=200)
    resumen: str = Field(default="", max_length=300)
    contenido: str = Field(default="")
    imagenDestacada: str = Field(default="")
    publicado: bool = False
