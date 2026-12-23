from pydantic import BaseModel, Field


class ConfiguracionPagosResponse(BaseModel):
    descuentoTransferenciaPct: float
    # Condiciones de pago de pedidos personalizados (no aplica a /tienda).
    adelantoPedidoPersonalizadoPct: float
    textoCondicionesPago: str
    pagoAlRecibirHabilitado: bool
    # Pago en cuotas para pedidos grandes (ver TipoPago.CUOTA).
    cuotasHabilitado: bool
    cuotasMontoMinimo: float
    cuotasMaximas: int

    @classmethod
    def from_model(cls, config) -> "ConfiguracionPagosResponse":
        return cls(
            descuentoTransferenciaPct=float(config.descuento_transferencia_pct),
            adelantoPedidoPersonalizadoPct=float(config.adelanto_pedido_personalizado_pct),
            textoCondicionesPago=config.texto_condiciones_pago,
            pagoAlRecibirHabilitado=config.pago_al_recibir_habilitado,
            cuotasHabilitado=config.cuotas_habilitado,
            cuotasMontoMinimo=float(config.cuotas_monto_minimo),
            cuotasMaximas=config.cuotas_maximas,
        )


class CondicionesPagoPublicasResponse(BaseModel):
    adelantoPedidoPersonalizadoPct: float
    textoCondicionesPago: str
    pagoAlRecibirHabilitado: bool
    cuotasHabilitado: bool
    cuotasMontoMinimo: float
    cuotasMaximas: int


class ActualizarConfiguracionPagosRequest(BaseModel):
    # Se recibe como fracción (0.035 = 3.5%), igual que DESCUENTO_TRANSFERENCIA.
    descuentoTransferenciaPct: float = Field(ge=0, le=1)
    adelantoPedidoPersonalizadoPct: float = Field(ge=0, le=1)
    textoCondicionesPago: str = Field(min_length=1, max_length=2000)
    pagoAlRecibirHabilitado: bool
    cuotasHabilitado: bool
    cuotasMontoMinimo: float = Field(ge=0)
    cuotasMaximas: int = Field(ge=2, le=12)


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
