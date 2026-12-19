from datetime import datetime, timezone

from sqlalchemy import ARRAY, DateTime, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base

#: Valores de fábrica, iguales a lo que hoy está hardcodeado en el frontend
#: (Header/Footer/Hero/WhatsAppButton/globals.css), para que una instalación
#: nueva sin configurar se vea igual que antes de este módulo.
NOMBRE_NEGOCIO_DEFECTO = "Llita.3D"
SLOGAN_DEFECTO = (
    "Medallas, trofeos, llaveros, pins y merchandising corporativo, impresos en 3D "
    "y personalizados a tu medida."
)
WHATSAPP_DEFECTO = "56948752240"
COLOR_PRIMARIO_DEFECTO = "#2F8AF9"
COLOR_ACENTO_DEFECTO = "#3EBAF4"


def _now() -> datetime:
    return datetime.now(timezone.utc)


class ConfiguracionMarca(Base):
    """Configuración de apariencia/marca editable desde /admin/configuracion/marca
    (dominio ADM), fila única id="global". Permite a Jefa (SUPERADMIN) cambiar
    logo, colores, nombre del negocio, slogan, WhatsApp y redes sociales sin
    tocar código. Mismo patrón que ConfiguracionPagos."""

    __tablename__ = "configuracion_marca"

    id: Mapped[str] = mapped_column(String(20), primary_key=True, default="global")
    nombre_negocio: Mapped[str] = mapped_column(String(120), default=NOMBRE_NEGOCIO_DEFECTO, nullable=False)
    slogan: Mapped[str] = mapped_column(String(300), default=SLOGAN_DEFECTO, nullable=False)
    whatsapp: Mapped[str] = mapped_column(String(20), default=WHATSAPP_DEFECTO, nullable=False)
    color_primario: Mapped[str] = mapped_column(String(7), default=COLOR_PRIMARIO_DEFECTO, nullable=False)
    color_acento: Mapped[str] = mapped_column(String(7), default=COLOR_ACENTO_DEFECTO, nullable=False)
    url_logo: Mapped[str | None] = mapped_column(String(500), default=None)
    url_logo_icon: Mapped[str | None] = mapped_column(String(500), default=None)
    url_favicon: Mapped[str | None] = mapped_column(String(500), default=None)
    redes_sociales: Mapped[dict] = mapped_column(JSONB, default=dict, nullable=False)
    #: Fotos promocionales del Hero de la home, administrables desde
    #: /admin/configuracion/marca. Orden = orden de aparición en el carrusel.
    #: Vacío -> se muestra la ilustración/animación del isotipo por defecto.
    imagenes_hero: Mapped[list[str]] = mapped_column(ARRAY(String), default=list, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)
