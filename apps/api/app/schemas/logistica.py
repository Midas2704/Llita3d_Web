from pydantic import BaseModel, Field


class EventoEnvioOut(BaseModel):
    estado: str
    fecha: str
    nota: str | None = None


class EnvioResponse(BaseModel):
    id: str
    pedidoId: str
    pedidoReferencia: str
    transportista: str | None
    tracking: str | None
    estado: str
    creadoEn: str
    historial: list[EventoEnvioOut]

    @classmethod
    def from_model(cls, envio) -> "EnvioResponse":
        return cls(
            id=str(envio.id),
            pedidoId=str(envio.pedido_id),
            pedidoReferencia=envio.pedido_referencia,
            transportista=envio.transportista,
            tracking=envio.tracking,
            estado=envio.estado,
            creadoEn=envio.created_at.isoformat(),
            historial=[EventoEnvioOut(**evento) for evento in envio.historial],
        )


class ActualizarEnvioRequest(BaseModel):
    transportista: str | None = None
    tracking: str | None = None
    estado: str | None = None
    nota: str | None = None


class TarifaEnvioResponse(BaseModel):
    id: str
    region: str
    precio: float
    activa: bool
    creadaEn: str

    @classmethod
    def from_model(cls, tarifa) -> "TarifaEnvioResponse":
        return cls(
            id=str(tarifa.id),
            region=tarifa.region,
            precio=float(tarifa.precio),
            activa=tarifa.activa,
            creadaEn=tarifa.creada_en.isoformat(),
        )


class CrearTarifaEnvioRequest(BaseModel):
    region: str = Field(min_length=1, max_length=80)
    precio: float = Field(ge=0)
    activa: bool = True


class ActualizarTarifaEnvioRequest(BaseModel):
    region: str | None = Field(default=None, min_length=1, max_length=80)
    precio: float | None = Field(default=None, ge=0)
    activa: bool | None = None
