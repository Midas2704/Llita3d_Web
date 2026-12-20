from datetime import datetime, timezone

from sqlalchemy import DateTime, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


def _now() -> datetime:
    return datetime.now(timezone.utc)


class TerminosCondiciones(Base):
    """Términos y condiciones de compra, fila única id="global", editable
    desde /admin/configuracion/terminos (SUPERADMIN) sin tocar código. Se
    muestran en la página pública /terminos. Mismo patrón que
    ConfiguracionPagos/ConfiguracionMarca."""

    __tablename__ = "terminos_condiciones"

    id: Mapped[str] = mapped_column(String(20), primary_key=True, default="global")
    condiciones_generales: Mapped[str] = mapped_column(Text, nullable=False)
    plazos_entrega: Mapped[str] = mapped_column(Text, nullable=False)
    condiciones_pago: Mapped[str] = mapped_column(Text, nullable=False)
    cancelaciones: Mapped[str] = mapped_column(Text, nullable=False)
    politica_devoluciones: Mapped[str] = mapped_column(Text, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)
