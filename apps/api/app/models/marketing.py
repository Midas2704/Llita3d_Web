import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


def _uuid() -> uuid.UUID:
    return uuid.uuid4()


def _now() -> datetime:
    return datetime.now(timezone.utc)


class TrabajoPortafolio(Base):
    """Trabajo mostrado en la galería pública /portafolio, gestionable desde
    /admin/portafolio (RF-WEB-POR). Dominio MKT. La categoría es texto libre
    para que Jefa pueda crear categorías nuevas sin tocar código."""

    __tablename__ = "trabajos_portafolio"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    titulo: Mapped[str] = mapped_column(String(200), nullable=False)
    descripcion: Mapped[str] = mapped_column(Text, default="")
    categoria: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    imagen_url: Mapped[str] = mapped_column(String(500), nullable=False)
    orden: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    visible: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)


class MensajeBanner(Base):
    """Mensaje del banner promocional (cinta animada) que se muestra en todo
    el sitio público. Jefa los crea/edita desde /admin/banner sin tocar
    código: cada mensaje queda guardado y se activa/desactiva cuando quiera
    (p. ej. dejar listo un mensaje de Navidad y activarlo solo esos días).
    Dominio MKT."""

    __tablename__ = "mensajes_banner"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    texto: Mapped[str] = mapped_column(String(200), nullable=False)
    icono: Mapped[str] = mapped_column(String(10), nullable=False, default="")
    activo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    orden: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)


class PostRRSS(Base):
    """Entrada de la agenda de contenido para redes sociales
    (/admin/marketing/calendario-rrss). No publica directamente en
    Instagram/Facebook/TikTok (requeriría apps verificadas ante Meta/TikTok):
    Jefa planifica aquí qué publicar y cuándo, y puede disparar un email de
    recordatorio (texto + foto) a EMAIL_NOTIFICACIONES el día que toque
    publicar. Dominio MKT."""

    __tablename__ = "posts_rrss"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    fecha_programada: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    red_social: Mapped[str] = mapped_column(String(20), nullable=False, default="TODAS")
    texto: Mapped[str] = mapped_column(Text, nullable=False)
    foto_url: Mapped[str | None] = mapped_column(String(500), default=None)
    estado: Mapped[str] = mapped_column(String(20), nullable=False, default="BORRADOR")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now)


class Campana(Base):
    """Campaña de marketing (E08): sin integración real con plataformas de
    anuncios, las métricas se registran a mano. Dominio MKT."""

    __tablename__ = "campanas_marketing"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    nombre: Mapped[str] = mapped_column(String(200), nullable=False)
    canal: Mapped[str] = mapped_column(String(30), nullable=False)
    estado: Mapped[str] = mapped_column(String(20), nullable=False, default="BORRADOR")
    fecha_inicio: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    fecha_fin: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    clientes_alcanzados: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    conversiones: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    notas: Mapped[str] = mapped_column(Text, nullable=False, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
