"""Integración con la API de Mercado Pago (Checkout Pro / Preference API).

No se usa el SDK oficial de Mercado Pago (evita una dependencia nueva para
dos llamadas HTTP simples); httpx ya es una dependencia del proyecto.
"""
import hashlib
import hmac

import httpx

from app.core.config import settings

MP_API_BASE = "https://api.mercadopago.com"


class MercadoPagoError(Exception):
    pass


def crear_preferencia(
    *,
    referencia: str,
    descripcion: str,
    monto: float,
    back_urls: dict[str, str],
    notification_url: str | None,
) -> dict:
    """Crea una Preference en Mercado Pago y devuelve la respuesta cruda de
    la API (incluye 'id' e 'init_point')."""
    payload: dict = {
        "items": [
            {
                "title": descripcion,
                "quantity": 1,
                "unit_price": monto,
                "currency_id": "CLP",
            }
        ],
        "external_reference": referencia,
        "back_urls": back_urls,
        "auto_return": "approved",
    }
    if notification_url:
        payload["notification_url"] = notification_url

    try:
        response = httpx.post(
            f"{MP_API_BASE}/checkout/preferences",
            json=payload,
            headers={"Authorization": f"Bearer {settings.mp_access_token}"},
            timeout=10,
        )
        response.raise_for_status()
    except httpx.HTTPError as exc:
        raise MercadoPagoError("No pudimos conectar con Mercado Pago.") from exc
    return response.json()


def obtener_pago(payment_id: str) -> dict:
    """Consulta el estado de un pago en Mercado Pago (usado por el webhook,
    que solo recibe un id y debe verificar el estado real con la API)."""
    try:
        response = httpx.get(
            f"{MP_API_BASE}/v1/payments/{payment_id}",
            headers={"Authorization": f"Bearer {settings.mp_access_token}"},
            timeout=10,
        )
        response.raise_for_status()
    except httpx.HTTPError as exc:
        raise MercadoPagoError("No pudimos verificar el pago con Mercado Pago.") from exc
    return response.json()


def verificar_firma_webhook(
    x_signature: str | None, x_request_id: str | None, data_id: str
) -> bool:
    """Valida el header x-signature según el esquema documentado por Mercado
    Pago (ts/v1 + HMAC-SHA256 sobre un manifest). Si no hay secreto
    configurado (MP_WEBHOOK_SECRET vacío) no se valida: ocurre mientras Jefa
    aún no termina de configurar las credenciales en el dashboard de MP."""
    if not settings.mp_webhook_secret:
        return True
    if not x_signature:
        return False

    partes = dict(parte.split("=", 1) for parte in x_signature.split(",") if "=" in parte)
    ts = partes.get("ts")
    v1 = partes.get("v1")
    if not ts or not v1:
        return False

    manifest = f"id:{data_id};request-id:{x_request_id or ''};ts:{ts};"
    firma_calculada = hmac.new(
        settings.mp_webhook_secret.encode(), manifest.encode(), hashlib.sha256
    ).hexdigest()
    return hmac.compare_digest(firma_calculada, v1)
