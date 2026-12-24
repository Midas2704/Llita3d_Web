import enum
import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


def _uuid() -> uuid.UUID:
    return uuid.uuid4()


def _now() -> datetime:
    return datetime.now(timezone.utc)


class TipoMision(str, enum.Enum):
    ACTIVIDAD = "ACTIVIDAD"
    RRSS = "RRSS"


class CondicionMisionTipo(str, enum.Enum):
    PEDIDOS_EN_MES = "PEDIDOS_EN_MES"
    TOTAL_GASTADO_MES = "TOTAL_GASTADO_MES"
    PRIMER_PEDIDO = "PRIMER_PEDIDO"
    NTH_PEDIDO = "NTH_PEDIDO"


class RecompensaMisionTipo(str, enum.Enum):
    DESCUENTO_PCT = "DESCUENTO_PCT"
    PUNTOS = "PUNTOS"
    REGALO_TEXTO = "REGALO_TEXTO"


class EstadoMisionCompletada(str, enum.Enum):
    PENDIENTE = "PENDIENTE"
    APROBADA = "APROBADA"
    RECHAZADA = "RECHAZADA"


class Mision(Base):
    """Definición de una misión creada por Jefa desde /admin/misiones, dominio
    MKT/CLI. Dos tipos: ACTIVIDAD (se evalúa y completa sola, ver
    app.services.misiones.verificar_misiones_actividad) y RRSS (el cliente
    reclama subiendo evidencia, Jefa aprueba/rechaza a mano)."""

    __tablename__ = "misiones"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    nombre: Mapped[str] = mapped_column(String(200), nullable=False)
    descripcion: Mapped[str] = mapped_column(Text, nullable=False, default="")
    tipo: Mapped[TipoMision] = mapped_column(Enum(TipoMision, name="tipo_mision"), nullable=False)
    activo: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    # Solo para tipo ACTIVIDAD.
    condicion_tipo: Mapped[CondicionMisionTipo | None] = mapped_column(
        Enum(CondicionMisionTipo, name="condicion_mision_tipo"), nullable=True
    )
    condicion_valor: Mapped[float | None] = mapped_column(Numeric(12, 2), nullable=True)
    # Ventana en días para evaluar PEDIDOS_EN_MES/TOTAL_GASTADO_MES (ej. 30).
    periodo_dias: Mapped[int | None] = mapped_column(Integer, nullable=True)

    # Solo para tipo RRSS.
    descripcion_accion: Mapped[str | None] = mapped_column(Text, nullable=True)
    requiere_url: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    recompensa_tipo: Mapped[RecompensaMisionTipo] = mapped_column(
        Enum(RecompensaMisionTipo, name="recompensa_mision_tipo"), nullable=False
    )
    recompensa_valor: Mapped[float | None] = mapped_column(Numeric(12, 2), nullable=True)
    recompensa_texto: Mapped[str | None] = mapped_column(String(300), nullable=True)
    usos_por_cliente: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)

    completadas: Mapped[list["MisionCompletada"]] = relationship(back_populates="mision")


class MisionCompletada(Base):
    """Una misión reclamada/completada por un cliente. Para ACTIVIDAD se crea
    directo en APROBADA (ver verificar_misiones_actividad); para RRSS nace en
    PENDIENTE y Jefa la revisa desde /admin/misiones."""

    __tablename__ = "misiones_completadas"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    cliente_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("clientes.id"), nullable=False, index=True
    )
    mision_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("misiones.id"), nullable=False, index=True
    )
    estado: Mapped[EstadoMisionCompletada] = mapped_column(
        Enum(EstadoMisionCompletada, name="estado_mision_completada"),
        nullable=False,
        default=EstadoMisionCompletada.PENDIENTE,
    )
    url_evidencia: Mapped[str | None] = mapped_column(String(500), nullable=True)
    nota_cliente: Mapped[str | None] = mapped_column(String(500), nullable=True)
    nota_staff: Mapped[str | None] = mapped_column(String(500), nullable=True)
    revisado_por_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), nullable=True
    )
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    revisado_en: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # Se marca true cuando la recompensa efectivamente se entrega (ver POST
    # .../canjear): genera código de cupón para DESCUENTO_PCT; para
    # PUNTOS/REGALO_TEXTO solo deja constancia (ver limitación en el router).
    recompensa_aplicada: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    codigo_cupon: Mapped[str | None] = mapped_column(String(40), nullable=True)

    mision: Mapped[Mision] = relationship(back_populates="completadas")
    cliente: Mapped["Cliente"] = relationship()  # noqa: F821
