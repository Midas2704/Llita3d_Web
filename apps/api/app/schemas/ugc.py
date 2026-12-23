from datetime import datetime

from pydantic import BaseModel, Field


class FotoClienteResponse(BaseModel):
    id: str
    clienteId: str
    clienteNombre: str | None = None
    pedidoId: str | None
    fotoUrl: str
    descripcion: str
    visible: bool
    creadoEn: datetime

    @classmethod
    def from_model(cls, foto, cliente_nombre: str | None = None) -> "FotoClienteResponse":
        return cls(
            id=str(foto.id),
            clienteId=str(foto.cliente_id),
            clienteNombre=cliente_nombre,
            pedidoId=str(foto.pedido_id) if foto.pedido_id else None,
            fotoUrl=foto.foto_url,
            descripcion=foto.descripcion,
            visible=foto.visible,
            creadoEn=foto.creado_en,
        )


class ActualizarFotoClienteRequest(BaseModel):
    visible: bool | None = None
    descripcion: str | None = Field(default=None, max_length=280)
