"""Notificaciones por WhatsApp al cliente cuando su pedido cambia de estado.

Mismo patrón que email.py/mercadopago.py/flow.py: sin WHATSAPP_TOKEN (y
WHATSAPP_PHONE_NUMBER_ID) configurados, los mensajes solo se loguean en
consola, nunca bloquean el flujo que los dispara. Un fallo real de la API de
WhatsApp Business (red, 4xx/5xx) tampoco se propaga: se loguea y se sigue,
porque perder una notificación no debe perder un pedido.

Usa la Cloud API de WhatsApp Business (Meta), enviando mensajes de texto
simples. Supuesto documentado: esto funciona mientras la conversación con el
cliente siga abierta dentro de la ventana de 24h que exige Meta (lo normal,
porque el cliente ya escribió por WhatsApp o dejó su teléfono en el
cotizador); si Meta la rechaza por eso, el error solo se loguea, igual que
cualquier otro fallo de red.
"""

import logging
import re

import httpx

from app.core.config import settings

logger = logging.getLogger("app.whatsapp")

GRAPH_API_BASE = "https://graph.facebook.com/v21.0"


def _formatear_telefono(telefono: str) -> str | None:
    """Normaliza a dígitos puros con código de país, como exige la Cloud API
    (sin '+', sin espacios). Supuesto: un número de 9 dígitos sin código de
    país es chileno (+56); cualquier otro formato se usa tal cual, con sus
    dígitos."""
    digitos = re.sub(r"\D", "", telefono or "")
    if not digitos:
        return None
    if len(digitos) == 9:
        return f"56{digitos}"
    return digitos


def _enviar(telefono: str | None, mensaje: str) -> None:
    if not telefono:
        return
    destino = _formatear_telefono(telefono)
    if not destino:
        return
    if not (settings.whatsapp_token and settings.whatsapp_phone_number_id):
        logger.info("[whatsapp simulado] a=%s mensaje=%s", destino, mensaje)
        return
    try:
        respuesta = httpx.post(
            f"{GRAPH_API_BASE}/{settings.whatsapp_phone_number_id}/messages",
            json={
                "messaging_product": "whatsapp",
                "to": destino,
                "type": "text",
                "text": {"body": mensaje, "preview_url": True},
            },
            headers={"Authorization": f"Bearer {settings.whatsapp_token}"},
            timeout=10,
        )
        respuesta.raise_for_status()
    except httpx.HTTPError:
        logger.exception("No se pudo enviar WhatsApp a %s", destino)


def _url_pedido(referencia: str) -> str:
    # TODO: cuando se mergee el tracking público de pedido (PR #91,
    # /pedido/[token]), cambiar este link por el público (no exige login) y
    # pasar el pedido completo en vez de solo la referencia.
    return f"{settings.public_web_url}/mi-cuenta/pedidos"


def enviar_whatsapp_cotizacion_lista(telefono: str, nombre: str, referencia: str, total: float) -> None:
    total_fmt = f"${total:,.0f}".replace(",", ".")
    mensaje = (
        f"Hola {nombre}, tu cotización de Llita.3D ({referencia}) ya está lista: {total_fmt}. "
        f"Revisa el detalle y elige cómo pagar aquí: {_url_pedido(referencia)}"
    )
    _enviar(telefono, mensaje)


def enviar_whatsapp_pago_confirmado(telefono: str, nombre: str, referencia: str) -> None:
    mensaje = (
        f"Hola {nombre}, confirmamos el pago de tu pedido {referencia} en Llita.3D. "
        f"Ya pasó a producción, te avisaremos cuando esté listo: {_url_pedido(referencia)}"
    )
    _enviar(telefono, mensaje)


def enviar_whatsapp_en_produccion(telefono: str, nombre: str, referencia: str) -> None:
    mensaje = (
        f"Hola {nombre}, tu pedido {referencia} de Llita.3D ya está en producción. "
        f"Puedes seguir su avance aquí: {_url_pedido(referencia)}"
    )
    _enviar(telefono, mensaje)


def enviar_whatsapp_pedido_listo(telefono: str, nombre: str, referencia: str) -> None:
    mensaje = (
        f"Hola {nombre}, tu pedido {referencia} de Llita.3D ya está listo para retiro o envío. "
        "Nos pondremos en contacto por aquí para coordinar."
    )
    _enviar(telefono, mensaje)


def enviar_whatsapp_envio_en_camino(
    telefono: str, nombre: str, referencia: str, transportista: str | None, tracking: str | None
) -> None:
    detalle = ""
    if transportista:
        detalle += f" Transportista: {transportista}."
    if tracking:
        detalle += f" Número de seguimiento: {tracking}."
    mensaje = f"Hola {nombre}, tu pedido {referencia} de Llita.3D ya va en camino.{detalle}"
    _enviar(telefono, mensaje)
