"""Notificaciones push a la app móvil de staff (apps/mobile/) vía el
servicio push de Expo. Mismo patrón "best-effort" que email.py: httpx
directo (sin expo-server-sdk, que es pesado), nunca lanza si falla, solo
loguea. Expo no exige credenciales para /v2/push/send, a diferencia de
Resend en email.py.
"""

import logging

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.push import PushTokenStaff

logger = logging.getLogger("app.push")

EXPO_PUSH_URL = "https://api.expo.io/v2/push/send"


def registrar_token(db: Session, staff_id, token: str, plataforma: str = "android") -> None:
    existente = db.scalar(select(PushTokenStaff).where(PushTokenStaff.token == token))
    if existente is not None:
        existente.staff_id = staff_id
        existente.plataforma = plataforma
        existente.activo = True
        db.add(existente)
    else:
        db.add(PushTokenStaff(staff_id=staff_id, token=token, plataforma=plataforma, activo=True))
    db.commit()


def _tokens_activos(db: Session, staff_ids: list | None = None) -> list[str]:
    stmt = select(PushTokenStaff.token).where(PushTokenStaff.activo.is_(True))
    if staff_ids is not None:
        stmt = stmt.where(PushTokenStaff.staff_id.in_(staff_ids))
    return list(db.scalars(stmt).all())


def enviar_push(
    db: Session,
    titulo: str,
    cuerpo: str,
    data: dict | None = None,
    staff_ids: list | None = None,
) -> None:
    """Envía una notificación push a todos los tokens activos (o solo a los
    de staff_ids si se pasa). Nunca bloquea el flujo que la dispara: un
    fallo de red o de Expo se loguea y se ignora."""
    tokens = _tokens_activos(db, staff_ids)
    if not tokens:
        return
    mensajes = [
        {"to": token, "title": titulo, "body": cuerpo, "data": data or {}, "sound": "default"}
        for token in tokens
    ]
    try:
        respuesta = httpx.post(EXPO_PUSH_URL, json=mensajes, timeout=10)
        respuesta.raise_for_status()
    except httpx.HTTPError:
        logger.exception("No se pudo enviar push (%s destinatarios, titulo=%s)", len(tokens), titulo)


def notificar_pedido_nuevo(db: Session, referencia: str, producto_nombre: str, pedido_id) -> None:
    enviar_push(
        db,
        "Pedido nuevo",
        f"{referencia}: {producto_nombre}",
        data={"pedidoId": str(pedido_id)},
    )


def notificar_pago_confirmado(db: Session, referencia: str, pedido_id) -> None:
    enviar_push(
        db,
        "Pago confirmado",
        f"{referencia} ya tiene el pago confirmado.",
        data={"pedidoId": str(pedido_id)},
    )
