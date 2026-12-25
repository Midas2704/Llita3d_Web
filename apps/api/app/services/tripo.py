"""Generación de modelos 3D con Tripo (tripo3d.com) para el cotizador
(/cotizar): el cliente sube una imagen de referencia o escribe un prompt de
texto y Tripo genera un modelo 3D que se adjunta a su solicitud SOL-xxxx.

No cotiza precio ni plazo: es solo una referencia 3D que adelanta parte del
trabajo de diseño antes del contacto. Jefa paga los créditos de generación
con su propia cuenta de Tripo; este servicio no agrega ningún límite de
costo propio más allá del rate limit por IP (ver app.core.rate_limit).

Tripo genera el modelo de forma asíncrona: se crea una tarea (texto o
imagen) y se hace polling de su estado hasta que termine. Esta llamada
bloquea la respuesta HTTP del endpoint mientras dura el polling (igual de
simple que openai_imagenes.py, sin colas ni websockets).

No se usa un SDK de terceros (misma razón que openai_imagenes.py: evitar
una dependencia nueva, httpx ya está en el proyecto).

Referencia: https://developers.tripo3d.com/en/docs/introduction
"""
import base64
import time

import httpx

from app.core.config import settings

TRIPO_API_BASE = "https://openapi.tripo3d.com/v3"
MODELO_TRIPO = "v3.5-20261108"
TIMEOUT_SEGUNDOS = 60
# Tope de espera para el polling del estado de la tarea (20 intentos x 3s =
# 1 minuto), para no dejar la solicitud HTTP del cotizador colgada indefinidamente.
MAX_INTENTOS_POLLING = 20
ESPERA_ENTRE_INTENTOS_SEGUNDOS = 3

ESTADOS_TERMINALES_FALLIDOS = ("failed", "cancelled", "banned", "expired")


class GeneracionModeloError(Exception):
    pass


def _headers() -> dict:
    return {"Authorization": f"Bearer {settings.tripo_api_key}"}


def _decodificar_data_url(data_url: str) -> tuple[bytes, str]:
    if not data_url.startswith("data:") or ";base64," not in data_url:
        raise GeneracionModeloError("Imagen inválida.")
    cabecera, _, datos = data_url.partition(",")
    mime = cabecera.removeprefix("data:").split(";")[0] or "image/png"
    try:
        return base64.b64decode(datos), mime
    except (ValueError, TypeError) as exc:
        raise GeneracionModeloError("No pudimos leer la imagen.") from exc


def _subir_imagen(data_url: str) -> str:
    """Sube la imagen de referencia a Tripo y devuelve el file_token a usar en la tarea."""
    contenido, mime = _decodificar_data_url(data_url)
    try:
        respuesta = httpx.post(
            f"{TRIPO_API_BASE}/files",
            headers=_headers(),
            files={"file": ("referencia.png", contenido, mime or "image/png")},
            timeout=TIMEOUT_SEGUNDOS,
        )
        respuesta.raise_for_status()
        data = respuesta.json()
    except httpx.HTTPError as exc:
        raise GeneracionModeloError("No pudimos subir la imagen a Tripo.") from exc
    try:
        return data["data"]["file_token"]
    except (KeyError, TypeError) as exc:
        raise GeneracionModeloError("Tripo no devolvió un token de imagen válido.") from exc


def _crear_tarea(ruta: str, payload: dict) -> str:
    try:
        respuesta = httpx.post(
            f"{TRIPO_API_BASE}/generation/{ruta}",
            headers={**_headers(), "Content-Type": "application/json"},
            json=payload,
            timeout=TIMEOUT_SEGUNDOS,
        )
        respuesta.raise_for_status()
        data = respuesta.json()
    except httpx.HTTPError as exc:
        raise GeneracionModeloError("No pudimos iniciar la generación del modelo 3D.") from exc
    try:
        return data["data"]["task_id"]
    except (KeyError, TypeError) as exc:
        raise GeneracionModeloError("Tripo no devolvió una tarea válida.") from exc


def _esperar_resultado(task_id: str) -> dict:
    """Hace polling de la tarea hasta que termine (éxito o falla) o se agote
    el número de intentos. Devuelve el `output` de Tripo en caso de éxito."""
    for _ in range(MAX_INTENTOS_POLLING):
        try:
            respuesta = httpx.get(
                f"{TRIPO_API_BASE}/tasks/{task_id}", headers=_headers(), timeout=TIMEOUT_SEGUNDOS
            )
            respuesta.raise_for_status()
            data = respuesta.json()["data"]
        except (httpx.HTTPError, KeyError, TypeError) as exc:
            raise GeneracionModeloError("No pudimos consultar el estado del modelo 3D.") from exc

        estado = data.get("status")
        if estado == "success":
            return data.get("output") or {}
        if estado in ESTADOS_TERMINALES_FALLIDOS:
            raise GeneracionModeloError("Tripo no pudo generar el modelo 3D. Intenta nuevamente.")
        time.sleep(ESPERA_ENTRE_INTENTOS_SEGUNDOS)

    raise GeneracionModeloError("La generación del modelo 3D está tardando demasiado. Intenta más tarde.")


def _resultado(task_id: str, output: dict) -> dict:
    model_url = output.get("model_url")
    if not model_url:
        raise GeneracionModeloError("Tripo no devolvió un modelo 3D válido.")
    return {
        "task_id": task_id,
        "model_url": model_url,
        "thumbnail_url": output.get("rendered_image_url") or output.get("generated_image_url"),
    }


def generar_modelo_desde_imagen(imagen_data_url: str) -> dict:
    """Sube una imagen de referencia y genera un modelo 3D con Tripo.
    Devuelve {"task_id", "model_url", "thumbnail_url"}."""
    file_token = _subir_imagen(imagen_data_url)
    task_id = _crear_tarea("image-to-model", {"input": file_token, "model": MODELO_TRIPO})
    output = _esperar_resultado(task_id)
    return _resultado(task_id, output)


def generar_modelo_desde_texto(prompt: str) -> dict:
    """Genera un modelo 3D con Tripo a partir de una descripción de texto.
    Devuelve {"task_id", "model_url", "thumbnail_url"}."""
    task_id = _crear_tarea("text-to-model", {"prompt": prompt.strip(), "model": MODELO_TRIPO})
    output = _esperar_resultado(task_id)
    return _resultado(task_id, output)
