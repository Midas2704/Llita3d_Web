from pydantic import BaseModel, Field


class EventoEtapaOut(BaseModel):
    etapa: str
    fecha: str
    nota: str | None = None


class OportunidadResponse(BaseModel):
    id: str
    titulo: str
    clienteNombre: str
    clienteEmail: str
    clienteTelefono: str
    valorEstimado: float | None
    origen: str
    etapa: str
    creadoEn: str
    historial: list[EventoEtapaOut]

    @classmethod
    def from_model(cls, oportunidad) -> "OportunidadResponse":
        return cls(
            id=str(oportunidad.id),
            titulo=oportunidad.titulo,
            clienteNombre=oportunidad.cliente_nombre,
            clienteEmail=oportunidad.cliente_email,
            clienteTelefono=oportunidad.cliente_telefono,
            valorEstimado=(
                float(oportunidad.valor_estimado) if oportunidad.valor_estimado is not None else None
            ),
            origen=oportunidad.origen,
            etapa=oportunidad.etapa,
            creadoEn=oportunidad.created_at.isoformat(),
            historial=[EventoEtapaOut(**evento) for evento in oportunidad.historial],
        )


class CrearOportunidadRequest(BaseModel):
    titulo: str = Field(min_length=2, max_length=200)
    clienteNombre: str = Field(min_length=2, max_length=200)
    clienteEmail: str = Field(min_length=3, max_length=255)
    clienteTelefono: str = Field(min_length=1, max_length=30)
    valorEstimado: float | None = None


class MoverEtapaOportunidadRequest(BaseModel):
    etapa: str
    nota: str | None = None
    valorEstimado: float | None = None


class NotaInternaResponse(BaseModel):
    id: str
    clienteId: str
    autor: str
    texto: str
    creadoEn: str

    @classmethod
    def from_model(cls, nota) -> "NotaInternaResponse":
        return cls(
            id=str(nota.id),
            clienteId=str(nota.cliente_id),
            autor=nota.autor,
            texto=nota.texto,
            creadoEn=nota.created_at.isoformat(),
        )


class CrearNotaInternaRequest(BaseModel):
    clienteId: str
    autor: str = Field(min_length=1, max_length=120)
    texto: str = Field(min_length=1, max_length=2000)
