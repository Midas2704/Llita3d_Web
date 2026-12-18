import enum
from datetime import datetime, timezone

from sqlalchemy import DateTime, Enum, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


def _now() -> datetime:
    return datetime.now(timezone.utc)


class MaterialImpresion(str, enum.Enum):
    """Materiales de filamento soportados por el taller (2 Bambu Lab A1).

    Alineado con MATERIALES_FILAMENTO en apps/web/lib/estadosInventario.ts
    (módulo Inventario, E04). Sin cámara cerrada no se trabaja ABS/ASA en
    producción real, pero se deja el material declarado para no romper el
    selector si se usa un filamento ABS aislado como excepción.
    """

    PLA = "PLA"
    PETG = "PETG"
    TPU = "TPU"
    ABS = "ABS"
    OTRO = "OTRO"


class ConfiguracionPrecioMaterial(Base):
    """Precio por gramo configurable de cada material, usado por la
    calculadora de precio del panel admin (/admin/calculadora). Dominio PRO."""

    __tablename__ = "configuraciones_precio_material"

    material: Mapped[MaterialImpresion] = mapped_column(
        Enum(MaterialImpresion, name="material_impresion"), primary_key=True
    )
    precio_gramo_clp: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)


class ParametrosCalculadora(Base):
    """Fila única con los parámetros globales de costo (máquina/electricidad/
    overhead) de la calculadora de precio. Dominio PRO."""

    __tablename__ = "parametros_calculadora"

    id: Mapped[str] = mapped_column(String(20), primary_key=True, default="global")
    costo_hora_maquina_clp: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    costo_kwh_clp: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    potencia_maquina_kw: Mapped[float] = mapped_column(Numeric(6, 3), nullable=False)
    overhead_pct: Mapped[float] = mapped_column(Numeric(5, 2), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)
