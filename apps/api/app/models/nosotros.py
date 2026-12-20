import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base

INTRO_DEFECTO = (
    "Llita.3D nació de una pasión por la impresión 3D y las ganas de acercar esta tecnología a "
    "personas, clubes y empresas que buscan piezas únicas, personalizadas y de calidad."
)
MISION_DEFECTO = (
    "Hacer que la impresión 3D sea accesible y confiable para cualquier proyecto: medallas para "
    "un campeonato, merchandising para una marca o esa pieza puntual que no se encuentra en "
    "ninguna tienda."
)
POR_QUE_DEFECTO = (
    "Porque permite crear piezas a medida sin los costos ni los tiempos de los moldes "
    "tradicionales. Cada diseño se puede ajustar, personalizar y producir en pocos días, "
    "adaptándose a lo que el cliente realmente necesita."
)


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _uuid() -> uuid.UUID:
    return uuid.uuid4()


class PaginaNosotros(Base):
    """Textos editables de la página pública /nosotros (dominio MKT), fila
    única id="global". Permite a Jefa (SUPERADMIN/MARKETING) cambiar la
    historia, misión y el texto de "por qué impresión 3D" sin tocar código."""

    __tablename__ = "pagina_nosotros"

    id: Mapped[str] = mapped_column(String(20), primary_key=True, default="global")
    intro: Mapped[str] = mapped_column(Text, default=INTRO_DEFECTO, nullable=False)
    mision: Mapped[str] = mapped_column(Text, default=MISION_DEFECTO, nullable=False)
    por_que_impresion_3d: Mapped[str] = mapped_column(Text, default=POR_QUE_DEFECTO, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)


class MiembroEquipo(Base):
    """Integrante del equipo mostrado en /nosotros, gestionable desde
    /admin/nosotros (dominio MKT). Mismo patrón que TrabajoPortafolio."""

    __tablename__ = "equipo_miembros"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    nombre: Mapped[str] = mapped_column(String(120), nullable=False)
    cargo: Mapped[str] = mapped_column(String(120), default="")
    descripcion: Mapped[str] = mapped_column(Text, default="")
    foto_url: Mapped[str | None] = mapped_column(String(500), default=None)
    orden: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    visible: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)
