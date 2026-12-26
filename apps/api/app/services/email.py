"""Envío de emails transaccionales vía Resend (resend.com).

Mismo patrón que mercadopago.py/flow.py: sin RESEND_API_KEY configurada
(vacía por defecto en .env), los emails solo se loguean en consola, nunca
bloquean el flujo que los dispara (registro, cotización, pago, etc). Un
fallo real de Resend (red, 4xx/5xx) tampoco se propaga: se loguea y se
sigue, porque perder un email no debe perder un pedido.
"""

import base64
import logging
from pathlib import Path

import httpx

from app.core.config import settings

logger = logging.getLogger("app.email")

RESEND_API_BASE = "https://api.resend.com"

_AZUL = "#2F8AF8"
_FONDO = "#0B1220"
_TEXTO = "#1F2937"


def _plantilla(
    titulo: str,
    parrafos: list[str],
    cta_texto: str | None = None,
    cta_url: str | None = None,
) -> str:
    estilo_p = f"margin:0 0 16px;color:{_TEXTO};font-size:15px;line-height:1.5;"
    cuerpo = "".join(f'<p style="{estilo_p}">{p}</p>' for p in parrafos)
    boton = ""
    if cta_texto and cta_url:
        estilo_boton = (
            f"background:{_AZUL};color:#fff;text-decoration:none;padding:12px 24px;"
            "border-radius:8px;font-weight:600;font-size:14px;display:inline-block;"
        )
        boton = f'<p style="margin:24px 0 0;"><a href="{cta_url}" style="{estilo_boton}">{cta_texto}</a></p>'
    return f"""
<!DOCTYPE html>
<html lang="es">
  <body style="margin:0;padding:0;background:#f3f4f6;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
           style="background:#f3f4f6;padding:32px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%"
                 style="max-width:520px;background:#ffffff;border-radius:12px;overflow:hidden;">
            <tr>
              <td style="background:{_FONDO};padding:20px 32px;">
                <span style="color:#fff;font-size:18px;font-weight:700;">Llita.3D</span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <h1 style="margin:0 0 16px;color:{_TEXTO};font-size:20px;">{titulo}</h1>
                {cuerpo}
                {boton}
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px;background:#f9fafb;border-top:1px solid #e5e7eb;">
                <p style="margin:0;color:#9ca3af;font-size:12px;">
                  Llita.3D · Impresión 3D a medida · llita3d.cl
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
"""


def _formato_clp(monto: float) -> str:
    return f"${monto:,.0f}".replace(",", ".")


def _enviar(
    destinatario: str | None,
    asunto: str,
    html: str,
    adjuntos: list[dict] | None = None,
) -> None:
    if not destinatario:
        return
    if not settings.resend_api_key:
        logger.info("[email simulado] a=%s asunto=%s", destinatario, asunto)
        return
    payload = {"from": settings.email_from, "to": [destinatario], "subject": asunto, "html": html}
    if adjuntos:
        payload["attachments"] = adjuntos
    try:
        respuesta = httpx.post(
            f"{RESEND_API_BASE}/emails",
            json=payload,
            headers={"Authorization": f"Bearer {settings.resend_api_key}"},
            timeout=10,
        )
        respuesta.raise_for_status()
    except httpx.HTTPError:
        logger.exception("No se pudo enviar email a %s (asunto: %s)", destinatario, asunto)


def _notificar_equipo(asunto: str, html: str, adjuntos: list[dict] | None = None) -> None:
    _enviar(settings.email_notificaciones, asunto, html, adjuntos)


# --- Emails al cliente ---


def enviar_bienvenida(email: str, nombre: str) -> None:
    html = _plantilla(
        f"¡Hola {nombre}!",
        [
            "Gracias por crear tu cuenta en Llita.3D.",
            "Desde tu cuenta puedes seguir tus cotizaciones y pedidos, ver el estado de "
            "producción y envío, y comprar directo en nuestra tienda.",
        ],
        cta_texto="Ir a mi cuenta",
        cta_url=f"{settings.public_web_url}/mi-cuenta",
    )
    _enviar(email, "Bienvenido/a a Llita.3D", html)


def enviar_confirmacion_solicitud(email: str, nombre: str, referencia: str, tipo: str) -> None:
    asunto_tipo = "cotización" if tipo == "SOLICITUD_COTIZACION" else "mensaje"
    html = _plantilla(
        "Recibimos tu solicitud",
        [
            f"Hola {nombre}, recibimos tu {asunto_tipo} con el número <strong>{referencia}</strong>.",
            "Te contactaremos a la brevedad por WhatsApp o correo para avanzar. Guarda este "
            "número por si necesitas referenciarla.",
        ],
    )
    _enviar(email, f"Recibimos tu solicitud {referencia}", html)


def _url_tracking(token_tracking: str) -> str:
    return f"{settings.public_web_url}/pedido/{token_tracking}"


def enviar_cotizacion_lista(
    email: str, nombre: str, referencia: str, total: float, token_tracking: str
) -> None:
    html = _plantilla(
        "Tu cotización está lista",
        [
            f"Hola {nombre}, tu pedido <strong>{referencia}</strong> ya tiene precio: "
            f"<strong>{_formato_clp(total)}</strong>.",
            "Ingresa a tu cuenta para revisar el detalle y elegir cómo pagar, o sigue tu "
            "pedido sin iniciar sesión con el link de abajo.",
        ],
        cta_texto="Seguir mi pedido",
        cta_url=_url_tracking(token_tracking),
    )
    _enviar(email, f"Tu cotización {referencia} está lista", html)


def enviar_pago_confirmado(email: str, nombre: str, referencia: str, token_tracking: str) -> None:
    html = _plantilla(
        "Pago confirmado",
        [
            f"Hola {nombre}, confirmamos el pago de tu pedido <strong>{referencia}</strong>.",
            "Tu pedido ya pasó a producción. Te avisaremos cuando esté listo.",
        ],
        cta_texto="Seguir mi pedido",
        cta_url=_url_tracking(token_tracking),
    )
    _enviar(email, f"Pago confirmado — pedido {referencia}", html)


def enviar_pedido_listo(email: str, nombre: str, referencia: str, token_tracking: str) -> None:
    html = _plantilla(
        "Tu pedido está listo",
        [
            f"Hola {nombre}, tu pedido <strong>{referencia}</strong> ya está listo para "
            "retiro o envío.",
            "Nos pondremos en contacto por WhatsApp para coordinar.",
        ],
        cta_texto="Seguir mi pedido",
        cta_url=_url_tracking(token_tracking),
    )
    _enviar(email, f"Tu pedido {referencia} está listo", html)


def enviar_recompensa_ganada(email: str, nombre: str, descripcion: str) -> None:
    html = _plantilla(
        "¡Ganaste una recompensa!",
        [
            f"Hola {nombre}, completaste tu tarjeta de fidelización Llita.3D 🎉",
            f"Tu recompensa: <strong>{descripcion}</strong>. Contáctanos por WhatsApp o pídela en tu "
            "próximo pedido.",
        ],
        cta_texto="Ver mi tarjeta",
        cta_url=f"{settings.public_web_url}/mi-cuenta/tarjeta",
    )
    _enviar(email, "¡Ganaste una recompensa en tu tarjeta Llita.3D!", html)


def enviar_envio_en_camino(
    email: str,
    nombre: str,
    referencia: str,
    transportista: str | None,
    tracking: str | None,
    token_tracking: str,
) -> None:
    detalle = []
    if transportista:
        detalle.append(f"Transportista: <strong>{transportista}</strong>.")
    if tracking:
        detalle.append(f"Número de seguimiento: <strong>{tracking}</strong>.")
    html = _plantilla(
        "Tu envío está en camino",
        [f"Hola {nombre}, tu pedido <strong>{referencia}</strong> ya va en camino.", *detalle],
        cta_texto="Seguir mi pedido",
        cta_url=_url_tracking(token_tracking),
    )
    _enviar(email, f"Tu pedido {referencia} va en camino", html)


def enviar_mockup_listo(email: str, nombre: str, referencia: str) -> None:
    html = _plantilla(
        "Tu mockup está listo",
        [
            f"Hola {nombre}, preparamos un mockup/preview del diseño para tu solicitud "
            f"<strong>{referencia}</strong>.",
            "Revísalo y dinos si lo apruebas o si prefieres pedir cambios antes de empezar la "
            "producción.",
        ],
        cta_texto="Ver mi mockup",
        cta_url=f"{settings.public_web_url}/cotizar/mockup/{referencia}",
    )
    _enviar(email, f"Tu mockup está listo — {referencia}", html)


def enviar_reset_password(email: str, token_url: str) -> None:
    """Listo para el flujo de recuperar contraseña (otro hilo lo conecta al
    endpoint que genera el token)."""
    html = _plantilla(
        "Recupera tu contraseña",
        [
            "Recibimos una solicitud para restablecer tu contraseña en Llita.3D.",
            "Si no fuiste tú, ignora este correo: tu cuenta sigue segura.",
        ],
        cta_texto="Restablecer contraseña",
        cta_url=token_url,
    )
    _enviar(email, "Restablece tu contraseña — Llita.3D", html)


def enviar_verificacion_email(email: str, nombre: str, token_url: str) -> None:
    html = _plantilla(
        f"Confirma tu correo, {nombre}",
        [
            "Falta un paso para activar tu cuenta en Llita.3D: confirma que este correo es tuyo.",
            "El link vence en 1 hora. Si no creaste esta cuenta, ignora este correo.",
        ],
        cta_texto="Verificar mi correo",
        cta_url=token_url,
    )
    _enviar(email, "Verifica tu correo — Llita.3D", html)


# --- Notificaciones al equipo (dueña/admin) ---


def notificar_equipo_nueva_solicitud(
    referencia: str, tipo: str, nombre: str, email_cliente: str, telefono: str
) -> None:
    asunto_tipo = "cotización" if tipo == "SOLICITUD_COTIZACION" else "contacto"
    html = _plantilla(
        f"Nueva solicitud de {asunto_tipo}",
        [
            f"<strong>{referencia}</strong> de {nombre}.",
            f"Correo: {email_cliente or '—'} · Teléfono: {telefono or '—'}.",
        ],
        cta_texto="Ver en el panel",
        cta_url=f"{settings.public_web_url}/admin/solicitudes",
    )
    _notificar_equipo(f"Nueva solicitud {referencia}", html)


def notificar_equipo_pago_confirmado(referencia: str, nombre_cliente: str, total: float | None) -> None:
    monto = _formato_clp(total) if total is not None else "—"
    html = _plantilla(
        "Pago confirmado",
        [f"El pedido <strong>{referencia}</strong> de {nombre_cliente} fue pagado ({monto})."],
        cta_texto="Ver pedido",
        cta_url=f"{settings.public_web_url}/admin/pedidos",
    )
    _notificar_equipo(f"Pago confirmado — pedido {referencia}", html)


def notificar_recordatorio_post_rrss(
    fecha_programada, red_social: str, texto: str, foto_url: str | None
) -> None:
    """Recordatorio de agenda de contenido (/admin/marketing/calendario-rrss):
    no publica nada directamente (Meta/TikTok requieren apps verificadas),
    solo avisa con el texto listo para copiar y, si la foto fue subida a
    nuestro propio servidor, la adjunta."""
    asunto = f"Recordatorio: publicar hoy en {red_social}"
    html = _plantilla(
        asunto,
        [
            f"Toca publicar hoy ({fecha_programada.strftime('%d-%m-%Y')}) en <strong>{red_social}</strong>.",
            f"Texto listo para copiar:<br><br>{texto.replace(chr(10), '<br>')}",
        ],
        cta_texto="Ver en el panel",
        cta_url=f"{settings.public_web_url}/admin/marketing/calendario-rrss",
    )
    adjuntos = None
    if foto_url and foto_url.startswith("/uploads/"):
        ruta = Path(settings.upload_dir) / foto_url.removeprefix("/uploads/")
        if ruta.exists():
            adjuntos = [
                {"filename": ruta.name, "content": base64.b64encode(ruta.read_bytes()).decode()}
            ]
    _notificar_equipo(asunto, html, adjuntos)


def notificar_equipo_respuesta_mockup(referencia: str, aprobado: bool, comentario: str | None) -> None:
    if aprobado:
        parrafos = [f"El cliente aprobó el mockup de la solicitud <strong>{referencia}</strong>."]
    else:
        parrafos = [
            f"El cliente pidió cambios al mockup de la solicitud <strong>{referencia}</strong>.",
            f"Comentario: {comentario or '—'}",
        ]
    html = _plantilla(
        "Aprobó el mockup" if aprobado else "Pidió cambios al mockup",
        parrafos,
        cta_texto="Ver en el panel",
        cta_url=f"{settings.public_web_url}/admin/solicitudes",
    )
    _notificar_equipo(f"Mockup {'aprobado' if aprobado else 'con cambios'} — {referencia}", html)
