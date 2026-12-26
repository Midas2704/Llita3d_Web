from datetime import datetime

from pydantic import BaseModel, Field

from app.models.misiones import (
    CondicionMisionTipo,
    EstadoMisionCompletada,
    RecompensaMisionTipo,
    TipoMision,
)


class MisionResponse(BaseModel):
    id: str
    nombre: str
    descripcion: str
    tipo: TipoMision
    activo: bool
    condicionTipo: CondicionMisionTipo | None
    condicionValor: float | None
    periodoDias: int | None
    descripcionAccion: str | None
    requiereUrl: bool
    recompensaTipo: RecompensaMisionTipo
    recompensaValor: float | None
    recompensaTexto: str | None
    usosPorCliente: int
    creadoEn: datetime

    @classmethod
    def from_model(cls, mision) -> "MisionResponse":
        return cls(
            id=str(mision.id),
            nombre=mision.nombre,
            descripcion=mision.descripcion,
            tipo=mision.tipo,
            activo=mision.activo,
            condicionTipo=mision.condicion_tipo,
            condicionValor=(float(mision.condicion_valor) if mision.condicion_valor is not None else None),
            periodoDias=mision.periodo_dias,
            descripcionAccion=mision.descripcion_accion,
            requiereUrl=mision.requiere_url,
            recompensaTipo=mision.recompensa_tipo,
            recompensaValor=(float(mision.recompensa_valor) if mision.recompensa_valor is not None else None),
            recompensaTexto=mision.recompensa_texto,
            usosPorCliente=mision.usos_por_cliente,
            creadoEn=mision.created_at,
        )


class CrearMisionRequest(BaseModel):
    nombre: str = Field(min_length=2, max_length=200)
    descripcion: str = Field(default="", max_length=2000)
    tipo: TipoMision
    activo: bool = True
    condicionTipo: CondicionMisionTipo | None = None
    condicionValor: float | None = None
    periodoDias: int | None = Field(default=None, ge=1, le=365)
    descripcionAccion: str | None = Field(default=None, max_length=2000)
    requiereUrl: bool = True
    recompensaTipo: RecompensaMisionTipo
    recompensaValor: float | None = None
    recompensaTexto: str | None = Field(default=None, max_length=300)
    usosPorCliente: int = Field(default=1, ge=1, le=999)


class ActualizarMisionRequest(CrearMisionRequest):
    pass


class MisionCompletadaResponse(BaseModel):
    id: str
    clienteId: str
    clienteNombre: str
    clienteEmail: str
    misionId: str
    misionNombre: str
    estado: EstadoMisionCompletada
    urlEvidencia: str | None
    notaCliente: str | None
    notaStaff: str | None
    creadoEn: datetime
    revisadoEn: datetime | None
    recompensaAplicada: bool
    codigoCupon: str | None

    @classmethod
    def from_model(cls, completada) -> "MisionCompletadaResponse":
        return cls(
            id=str(completada.id),
            clienteId=str(completada.cliente_id),
            clienteNombre=completada.cliente.nombre,
            clienteEmail=completada.cliente.email,
            misionId=str(completada.mision_id),
            misionNombre=completada.mision.nombre,
            estado=completada.estado,
            urlEvidencia=completada.url_evidencia,
            notaCliente=completada.nota_cliente,
            notaStaff=completada.nota_staff,
            creadoEn=completada.creado_en,
            revisadoEn=completada.revisado_en,
            recompensaAplicada=completada.recompensa_aplicada,
            codigoCupon=completada.codigo_cupon,
        )


class ReclamarMisionRequest(BaseModel):
    urlEvidencia: str | None = Field(default=None, max_length=500)
    notaCliente: str | None = Field(default=None, max_length=500)


class RevisarMisionCompletadaRequest(BaseModel):
    aprobar: bool
    notaStaff: str | None = Field(default=None, max_length=500)


class MisionDisponibleResponse(BaseModel):
    """Estado de una misión activa para el cliente autenticado: si ya la
    completó (y cuántas veces, vs. el máximo permitido), progreso actual
    para las de ACTIVIDAD, y si tiene una reclamación pendiente de revisión."""

    mision: MisionResponse
    vecesCompletadas: int
    puedeCompletarDeNuevo: bool
    progresoActual: float | None
    tienePendiente: bool
    completadasSinCanjear: list[MisionCompletadaResponse]


class CanjearRecompensaResponse(BaseModel):
    completada: MisionCompletadaResponse
    mensaje: str


class MisionDestacadaResponse(BaseModel):
    """Versión pública y liviana de una misión activa, para la sección "Gana
    recompensas" del home: sin datos de cliente."""

    id: str
    nombre: str
    descripcion: str
    tipo: TipoMision
    recompensaResumen: str

    @classmethod
    def from_model(cls, mision) -> "MisionDestacadaResponse":
        if mision.recompensa_tipo == RecompensaMisionTipo.DESCUENTO_PCT:
            resumen = f"{mision.recompensa_valor}% de descuento"
        elif mision.recompensa_tipo == RecompensaMisionTipo.PUNTOS:
            resumen = f"{mision.recompensa_valor} puntos"
        else:
            resumen = mision.recompensa_texto or "Regalo sorpresa"
        return cls(
            id=str(mision.id),
            nombre=mision.nombre,
            descripcion=mision.descripcion,
            tipo=mision.tipo,
            recompensaResumen=resumen,
        )
