from pydantic import BaseModel


class ResultadoBusqueda(BaseModel):
    id: str
    titulo: str
    descripcion: str
    url: str


class SeccionBusqueda(BaseModel):
    seccion: str
    etiqueta: str
    items: list[ResultadoBusqueda]


class BusquedaResponse(BaseModel):
    query: str
    secciones: list[SeccionBusqueda]
    total: int
