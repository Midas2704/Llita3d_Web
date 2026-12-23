import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, ForeignKey, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


def _uuid() -> uuid.UUID:
    return uuid.uuid4()


def _now() -> datetime:
    return datetime.now(timezone.utc)


class PushTokenStaff(Base):
    """Token de notificaciones push (Expo) de un usuario de staff logueado
    en la app móvil (apps/mobile/). Un mismo staff_id puede tener varios
    tokens (distintos dispositivos); se desactivan (activo=False) en vez de
    borrarse cuando Expo responde DeviceNotRegistered, para no perder el
    historial."""

    __tablename__ = "push_tokens_staff"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=_uuid)
    staff_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    token: Mapped[str] = mapped_column(String(255), nullable=False, unique=True)
    plataforma: Mapped[str] = mapped_column(String(20), default="android")
    activo: Mapped[bool] = mapped_column(Boolean, default=True)
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
