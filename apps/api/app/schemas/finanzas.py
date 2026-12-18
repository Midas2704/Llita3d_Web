from pydantic import BaseModel, Field


class GastoResponse(BaseModel):
    id: str
    categoria: str
    descripcion: str
    monto: float
    fecha: str
    creadoEn: str

    @classmethod
    def from_model(cls, gasto) -> "GastoResponse":
        return cls(
            id=str(gasto.id),
            categoria=gasto.categoria,
            descripcion=gasto.descripcion,
            monto=float(gasto.monto),
            fecha=gasto.fecha.isoformat(),
            creadoEn=gasto.created_at.isoformat(),
        )


class CrearGastoRequest(BaseModel):
    categoria: str
    descripcion: str = Field(min_length=1, max_length=2000)
    monto: float = Field(ge=0)
    fecha: str
