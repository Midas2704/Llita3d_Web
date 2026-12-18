from pydantic import BaseModel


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
