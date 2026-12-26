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


class MaquinaImpresionItem(BaseModel):
    nombre: str = Field(min_length=1, max_length=120)
    descripcion: str = Field(min_length=1, max_length=500)


class CaracteristicaImpresionItem(BaseModel):
    label: str = Field(min_length=1, max_length=80)
    valor: str = Field(min_length=1, max_length=120)


class MaterialImpresionItem(BaseModel):
    nombre: str = Field(min_length=1, max_length=40)
    texto: str = Field(min_length=1, max_length=400)


class ConfiguracionGlobalResponse(BaseModel):
    emailContactoPublico: str
    horarioAtencion: str
    zonaCobertura: str
    tiempoRespuestaCotizacion: str
    limiteIntentosIaCotizador: int
    limiteIntentosIaDiseno: int
    umbralStockBajoDefectoGramos: int
    impresion3dMaquinas: list[MaquinaImpresionItem]
    impresion3dCaracteristicas: list[CaracteristicaImpresionItem]
    impresion3dMateriales: list[MaterialImpresionItem]
    impresion3dNotaAbsAsa: str

    @classmethod
    def from_model(cls, config) -> "ConfiguracionGlobalResponse":
        return cls(
            emailContactoPublico=config.email_contacto_publico,
            horarioAtencion=config.horario_atencion,
            zonaCobertura=config.zona_cobertura,
            tiempoRespuestaCotizacion=config.tiempo_respuesta_cotizacion,
            limiteIntentosIaCotizador=config.limite_intentos_ia_cotizador,
            limiteIntentosIaDiseno=config.limite_intentos_ia_diseno,
            umbralStockBajoDefectoGramos=config.umbral_stock_bajo_default_gramos,
            impresion3dMaquinas=config.impresion3d_maquinas,
            impresion3dCaracteristicas=config.impresion3d_caracteristicas,
            impresion3dMateriales=config.impresion3d_materiales,
            impresion3dNotaAbsAsa=config.impresion3d_nota_abs_asa,
        )


class ActualizarConfiguracionGlobalRequest(BaseModel):
    emailContactoPublico: str | None = Field(default=None, min_length=3, max_length=200)
    horarioAtencion: str | None = Field(default=None, min_length=1, max_length=300)
    zonaCobertura: str | None = Field(default=None, min_length=1, max_length=300)
    tiempoRespuestaCotizacion: str | None = Field(default=None, min_length=1, max_length=300)
    limiteIntentosIaCotizador: int | None = Field(default=None, ge=0, le=50)
    limiteIntentosIaDiseno: int | None = Field(default=None, ge=0, le=50)
    umbralStockBajoDefectoGramos: int | None = Field(default=None, ge=0, le=100000)
    impresion3dMaquinas: list[MaquinaImpresionItem] | None = Field(default=None, max_length=10)
    impresion3dCaracteristicas: list[CaracteristicaImpresionItem] | None = Field(default=None, max_length=20)
    impresion3dMateriales: list[MaterialImpresionItem] | None = Field(default=None, max_length=20)
    impresion3dNotaAbsAsa: str | None = Field(default=None, min_length=1, max_length=1000)


class PreguntaFrecuenteResponse(BaseModel):
    id: str
    pregunta: str
    respuesta: str
    activa: bool
    orden: int

    @classmethod
    def from_model(cls, pregunta) -> "PreguntaFrecuenteResponse":
        return cls(
            id=str(pregunta.id),
            pregunta=pregunta.pregunta,
            respuesta=pregunta.respuesta,
            activa=pregunta.activa,
            orden=pregunta.orden,
        )


class CrearPreguntaFrecuenteRequest(BaseModel):
    pregunta: str = Field(min_length=2, max_length=300)
    respuesta: str = Field(min_length=2, max_length=2000)


class ActualizarPreguntaFrecuenteRequest(BaseModel):
    pregunta: str | None = Field(default=None, min_length=2, max_length=300)
    respuesta: str | None = Field(default=None, min_length=2, max_length=2000)
    activa: bool | None = None


class OrdenPreguntaItem(BaseModel):
    id: str
    orden: int


class ReordenarPreguntasFrecuentesRequest(BaseModel):
    items: list[OrdenPreguntaItem]
