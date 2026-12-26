from datetime import datetime

from pydantic import BaseModel, Field

from app.models.puntos import TipoMovimientoPuntos


class ConfiguracionPuntosResponse(BaseModel):
    clpPorPunto: float
    valorPuntoClp: float
    activo: bool


class ActualizarConfiguracionPuntosRequest(BaseModel):
    clpPorPunto: float = Field(gt=0)
    valorPuntoClp: float = Field(gt=0)
    activo: bool


class MovimientoPuntosResponse(BaseModel):
    id: str
    tipo: TipoMovimientoPuntos
    puntos: int
    nota: str | None
    pedidoReferencia: str | None = None
    creadoEn: datetime


class MisPuntosResponse(BaseModel):
    saldo: int
    valorPuntoClp: float
    historial: list[MovimientoPuntosResponse]


class RankingClienteResponse(BaseModel):
    clienteId: str
    nombre: str
    email: str
    puntosSaldo: int
