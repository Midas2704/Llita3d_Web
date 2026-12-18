from pydantic import BaseModel, Field


class ConfiguracionPagosResponse(BaseModel):
    descuentoTransferenciaPct: float

    @classmethod
    def from_model(cls, config) -> "ConfiguracionPagosResponse":
        return cls(descuentoTransferenciaPct=float(config.descuento_transferencia_pct))


class ActualizarConfiguracionPagosRequest(BaseModel):
    # Se recibe como fracción (0.035 = 3.5%), igual que DESCUENTO_TRANSFERENCIA.
    descuentoTransferenciaPct: float = Field(ge=0, le=1)
