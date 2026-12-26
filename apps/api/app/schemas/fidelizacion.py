from datetime import datetime

from pydantic import BaseModel, Field


class RecompensaResponse(BaseModel):
    id: str
    numeroRecompensa: int
    tipo: str
    descripcion: str
    canjeada: bool
    creadoEn: datetime
    canjeadaEn: datetime | None

    @classmethod
    def from_model(cls, recompensa) -> "RecompensaResponse":
        return cls(
            id=str(recompensa.id),
            numeroRecompensa=recompensa.numero_recompensa,
            tipo=recompensa.tipo.value,
            descripcion=recompensa.descripcion,
            canjeada=recompensa.canjeada,
            creadoEn=recompensa.creado_en,
            canjeadaEn=recompensa.canjeada_en,
        )


class SelloResponse(BaseModel):
    selloNumero: int
    creadoEn: datetime

    @classmethod
    def from_model(cls, sello) -> "SelloResponse":
        return cls(selloNumero=sello.sello_numero, creadoEn=sello.creado_en)


class MiTarjetaResponse(BaseModel):
    tieneTarjeta: bool
    sellosActuales: int
    sellosParaRecompensa: int
    recompensasGanadas: int
    recompensasCanjeadas: int
    sellos: list[SelloResponse]
    recompensas: list[RecompensaResponse]


class TarjetaAdminResponse(BaseModel):
    id: str
    clienteId: str
    clienteNombre: str
    clienteEmail: str
    sellosActuales: int
    sellosParaRecompensa: int
    recompensasGanadas: int
    recompensasCanjeadas: int
    recompensasPendientes: int
    activa: bool
    creadoEn: datetime


class ConfigFidelizacionResponse(BaseModel):
    activa: bool
    sellosParaRecompensa: int
    tipoRecompensa: str
    descripcionRecompensa: str
    mostrarProgresoPublico: bool

    @classmethod
    def from_model(cls, config) -> "ConfigFidelizacionResponse":
        return cls(
            activa=config.activa,
            sellosParaRecompensa=config.sellos_para_recompensa,
            tipoRecompensa=config.tipo_recompensa.value,
            descripcionRecompensa=config.descripcion_recompensa,
            mostrarProgresoPublico=config.mostrar_progreso_publico,
        )


class ActualizarConfigFidelizacionRequest(BaseModel):
    activa: bool
    sellosParaRecompensa: int = Field(ge=1, le=100)
    tipoRecompensa: str
    descripcionRecompensa: str = Field(min_length=1, max_length=500)
    mostrarProgresoPublico: bool


class AjustarSellosRequest(BaseModel):
    delta: int = Field(ge=-1000, le=1000)
    nota: str = Field(min_length=1, max_length=300)


class CanjearRecompensaRequest(BaseModel):
    numeroRecompensa: int
