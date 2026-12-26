"""Notificaciones push del navegador (Web Push API / PWA).

Mismo patrón que app/services/email.py: sin VAPID_PRIVATE_KEY/VAPID_PUBLIC_KEY
configuradas (vacías por defecto en .env), el envío solo se loguea en
consola. Un fallo real (suscripción vencida, red) tampoco se propaga: se
loguea y se sigue, porque perder una notificación push no debe perder un
pedido ni romper el cambio de estado que la dispara.
"""

import json
import logging
import uuid

from pywebpush import WebPushException, webpush
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.comercial import PushSubscription

logger = logging.getLogger("app.push")


def enviar_push_cliente(
    db: Session, cliente_id: uuid.UUID, titulo: str, cuerpo: str, url: str = "/mi-cuenta"
) -> None:
    """Envía una notificación push a todas las suscripciones activas de
    `cliente_id`. No hace commit: si el llamador ya tiene una transacción en
    curso (p. ej. tras cambiar el estado de un pedido), esto se ejecuta
    después del commit de esa transacción para no bloquearla con llamadas de
    red; si una suscripción resulta inválida (410 Gone) se marca `activo`
    en False y SÍ se hace commit de ese cambio puntual."""
    if not settings.push_habilitado:
        logger.info("[push simulado] cliente=%s titulo=%s cuerpo=%s", cliente_id, titulo, cuerpo)
        return

    suscripciones = db.scalars(
        select(PushSubscription).where(
            PushSubscription.cliente_id == cliente_id, PushSubscription.activo.is_(True)
        )
    ).all()
    if not suscripciones:
        return

    payload = _payload_json(titulo, cuerpo, url)
    for suscripcion in suscripciones:
        _enviar_una(db, suscripcion, payload)


def _payload_json(titulo: str, cuerpo: str, url: str) -> str:
    return json.dumps({"titulo": titulo, "cuerpo": cuerpo, "url": url})


def _enviar_una(db: Session, suscripcion: PushSubscription, payload: str) -> None:
    try:
        webpush(
            subscription_info={
                "endpoint": suscripcion.endpoint,
                "keys": {"p256dh": suscripcion.p256dh, "auth": suscripcion.auth},
            },
            data=payload,
            vapid_private_key=settings.vapid_private_key,
            vapid_claims={"sub": settings.vapid_claims_sub},
        )
    except WebPushException as exc:
        respuesta = exc.response
        if respuesta is not None and respuesta.status_code in (404, 410):
            suscripcion.activo = False
            db.add(suscripcion)
            db.commit()
        else:
            logger.exception("No se pudo enviar push a cliente=%s", suscripcion.cliente_id)
