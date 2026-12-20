from datetime import datetime, timezone

from sqlalchemy import ARRAY, Boolean, DateTime, Integer, String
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
    #: Columna heredada de la versión anterior del Hero (carrusel de fotos).
    #: Ya no se usa para renderizar la home (ver hero_imagen_url) — se
    #: mantiene sin eliminar para no perder datos ni hacer una migración
    #: destructiva.
    imagenes_hero: Mapped[list[str]] = mapped_column(ARRAY(String), default=list, nullable=False)

    #: Portada (Hero) administrable: una única imagen o GIF, elegida por el
    #: administrador desde /admin/configuracion/marca. Sin imagen
    #: configurada (None) se muestra una composición centrada en el texto,
    #: sin placeholder ni animación por defecto.
    hero_imagen_url: Mapped[str | None] = mapped_column(String(500), default=None)
    hero_imagen_alt: Mapped[str | None] = mapped_column(String(200), default=None)
    #: Imagen opcional específica para móvil; si es None se usa hero_imagen_url.
    hero_imagen_mobil_url: Mapped[str | None] = mapped_column(String(500), default=None)
    hero_imagen_mobil_alt: Mapped[str | None] = mapped_column(String(200), default=None)
    #: "contain" (por defecto, imagen completa) o "cover" (rellenar espacio).
    hero_ajuste: Mapped[str] = mapped_column(String(10), default="contain", nullable=False)
    hero_posicion_x: Mapped[int] = mapped_column(Integer, default=50, nullable=False)
    hero_posicion_y: Mapped[int] = mapped_column(Integer, default=50, nullable=False)
    #: Zoom en porcentaje (100 = sin zoom), limitado en el schema a 100-150.
    hero_zoom: Mapped[int] = mapped_column(Integer, default=100, nullable=False)

    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)


class MedioHero(Base):
    """Historial de imágenes/GIF subidos para la portada (Hero), para que el
    administrador pueda volver a seleccionar una imagen ya subida sin
    duplicar el archivo ni tener que subirla de nuevo. No se borra el
    archivo cuando se quita la selección del Hero, solo cuando se elimina
    explícitamente desde este historial."""

    __tablename__ = "medios_hero"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    url: Mapped[str] = mapped_column(String(500), nullable=False)
    alt: Mapped[str | None] = mapped_column(String(200), default=None)
    es_animado: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
