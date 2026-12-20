"""Envío de email transaccional. Mientras no haya proveedor configurado
(settings.email_habilitado == False, SMTP_HOST vacío) no se envía nada de
verdad: el llamador debe decidir qué hacer con el contenido (p. ej.
devolverlo en la respuesta para pruebas). Otro hilo puede reemplazar el
cuerpo de enviar_email() por un proveedor transaccional real (Resend,
Postmark, SES, etc.) sin tocar a quienes la llaman."""

import logging
import smtplib
from email.mime.text import MIMEText

from app.core.config import settings

logger = logging.getLogger("llita3d.email")


def enviar_email(destinatario: str, asunto: str, cuerpo_texto: str) -> bool:
    """Devuelve True si se envió (o se intentó enviar) un correo real,
    False si no hay proveedor configurado (modo desarrollo: el llamador
    debe manejar ese caso, p. ej. mostrando el contenido en la respuesta)."""
    if not settings.email_habilitado:
        logger.info("Email no configurado (SMTP_HOST vacío). Destinatario=%s Asunto=%s", destinatario, asunto)
        return False

    mensaje = MIMEText(cuerpo_texto)
    mensaje["Subject"] = asunto
    mensaje["From"] = settings.smtp_from
    mensaje["To"] = destinatario

    with smtplib.SMTP(settings.smtp_host, settings.smtp_port) as smtp:
        smtp.starttls()
        if settings.smtp_user:
            smtp.login(settings.smtp_user, settings.smtp_password)
        smtp.sendmail(settings.smtp_from, [destinatario], mensaje.as_string())
    return True
