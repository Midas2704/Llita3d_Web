import enum
import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, Enum, ForeignKey, Integer, Numeric, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


def _uuid() -> uuid.UUID:
    return uuid.uuid4()


def _now() -> datetime:
    return datetime.now(timezone.utc)


# Valores por defecto (CLP) hasta que Jefa los ajuste desde /admin/puntos:
# 1 punto cada $100 CLP pagados, y cada punto vale $10 CLP de descuento (10%
# de "vuelta" sobre lo pagado si se canjea todo).
CLP_POR_PUNTO_DEFAULT = 100
VALOR_PUNTO_CLP_DEFAULT = 10


class ConfiguracionPuntos(Base):
    """Fila única (id="global") con la tasa de acumulación y el valor de
    canje, editable desde /admin/puntos."""

    __tablename__ = "configuracion_puntos"

    id: Mapped[str] = mapped_column(String(20), primary_key=True, default="global")
    clp_por_punto: Mapped[float] = mapped_column(
        Numeric(12, 2), nullable=False, default=CLP_POR_PUNTO_DEFAULT
    )
    valor_punto_clp: Mapped[float] = mapped_column(
        Numeric(12, 2), nullable=False, default=VALOR_PUNTO_CLP_DEFAULT
    )
    activo: Mapped[bool] = mapped_column(default=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)


class TipoMovimientoPuntos(str, enum.Enum):
    ACUMULACION = "ACUMULACION"
    CANJE = "CANJE"
    AJUSTE = "AJUSTE"


class MovimientoPuntos(Base):
    """Historial de puntos de un cliente: acumulación al pagar un pedido
    (puntos > 0), canje como descuento en el checkout (puntos < 0), o un
    ajuste manual. `Cliente.puntos_saldo` es el valor cacheado (siempre
    recalculable sumando este historial) usado para el ranking y para
    validar canjes sin tener que sumar todo cada vez."""

    __tablename__ = "movimientos_puntos"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    cliente_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("clientes.id"), nullable=False, index=True
    )
    pedido_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("pedidos.id"), nullable=True
    )
    tipo: Mapped[TipoMovimientoPuntos] = mapped_column(
        Enum(TipoMovimientoPuntos, name="tipo_movimiento_puntos"), nullable=False
    )
    puntos: Mapped[int] = mapped_column(Integer, nullable=False)
    nota: Mapped[str | None] = mapped_column(String(300), nullable=True)
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)

    cliente: Mapped["Cliente"] = relationship()  # noqa: F821
    pedido: Mapped["Pedido | None"] = relationship()  # noqa: F821
