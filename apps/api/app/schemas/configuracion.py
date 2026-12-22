from pydantic import BaseModel, Field


class ConfiguracionPagosResponse(BaseModel):
    descuentoTransferenciaPct: float
    # Condiciones de pago de pedidos personalizados (no aplica a /tienda).
    adelantoPedidoPersonalizadoPct: float
    textoCondicionesPago: str
    pagoAlRecibirHabilitado: bool

    @classmethod
    def from_model(cls, config) -> "ConfiguracionPagosResponse":
        return cls(
            descuentoTransferenciaPct=float(config.descuento_transferencia_pct),
            adelantoPedidoPersonalizadoPct=float(config.adelanto_pedido_personalizado_pct),
            textoCondicionesPago=config.texto_condiciones_pago,
            pagoAlRecibirHabilitado=config.pago_al_recibir_habilitado,
        )


class CondicionesPagoPublicasResponse(BaseModel):
    adelantoPedidoPersonalizadoPct: float
    textoCondicionesPago: str
    pagoAlRecibirHabilitado: bool


class ActualizarConfiguracionPagosRequest(BaseModel):
    # Se recibe como fracción (0.035 = 3.5%), igual que DESCUENTO_TRANSFERENCIA.
    descuentoTransferenciaPct: float = Field(ge=0, le=1)
    adelantoPedidoPersonalizadoPct: float = Field(ge=0, le=1)
    textoCondicionesPago: str = Field(min_length=1, max_length=2000)
    pagoAlRecibirHabilitado: bool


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


class DescuentoVolumenResponse(BaseModel):
    id: str
    cantidadMinima: int
    porcentaje: float
    activo: bool
    orden: int

    @classmethod
    def from_model(cls, tramo) -> "DescuentoVolumenResponse":
        return cls(
            id=str(tramo.id),
            cantidadMinima=tramo.cantidad_minima,
            porcentaje=float(tramo.porcentaje),
            activo=tramo.activo,
            orden=tramo.orden,
        )


class CrearDescuentoVolumenRequest(BaseModel):
    cantidadMinima: int = Field(ge=1)
    porcentaje: float = Field(ge=0, le=100)
    activo: bool = True


class ActualizarDescuentoVolumenRequest(BaseModel):
    cantidadMinima: int = Field(ge=1)
    porcentaje: float = Field(ge=0, le=100)
    activo: bool
