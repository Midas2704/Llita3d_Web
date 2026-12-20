from pydantic import BaseModel, Field


class ConfiguracionPagosResponse(BaseModel):
    descuentoTransferenciaPct: float

    @classmethod
    def from_model(cls, config) -> "ConfiguracionPagosResponse":
        return cls(descuentoTransferenciaPct=float(config.descuento_transferencia_pct))


class ActualizarConfiguracionPagosRequest(BaseModel):
    # Se recibe como fracción (0.035 = 3.5%), igual que DESCUENTO_TRANSFERENCIA.
    descuentoTransferenciaPct: float = Field(ge=0, le=1)


class TerminosCondicionesResponse(BaseModel):
    condicionesGenerales: str
    plazosEntrega: str
    condicionesPago: str
    cancelaciones: str
    politicaDevoluciones: str

    @classmethod
    def from_model(cls, config) -> "TerminosCondicionesResponse":
        return cls(
            condicionesGenerales=config.condiciones_generales,
            plazosEntrega=config.plazos_entrega,
            condicionesPago=config.condiciones_pago,
            cancelaciones=config.cancelaciones,
            politicaDevoluciones=config.politica_devoluciones,
        )


class ActualizarTerminosCondicionesRequest(BaseModel):
    condicionesGenerales: str | None = Field(default=None, min_length=1, max_length=20000)
    plazosEntrega: str | None = Field(default=None, min_length=1, max_length=20000)
    condicionesPago: str | None = Field(default=None, min_length=1, max_length=20000)
    cancelaciones: str | None = Field(default=None, min_length=1, max_length=20000)
    politicaDevoluciones: str | None = Field(default=None, min_length=1, max_length=20000)
