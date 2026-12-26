"""Generación de texto con IA para redes sociales (caption del portafolio).

Mismo patrón que openai_imagenes.py/mercadopago.py: sin OPENAI_API_KEY
configurada, el llamador debe usar generar_caption_template() en vez de
generar_caption_portafolio(). Sin SDK oficial de OpenAI, usa httpx (ya es
dependencia del proyecto).
"""
import re
import unicodedata

import httpx

from app.core.config import settings

OPENAI_API_BASE = "https://api.openai.com/v1"
MODELO_TEXTO = "gpt-4o-mini"

HASHTAGS_BASE = ("#impresion3d", "#impresion3dchile", "#llita3d", "#bambulab", "#pla", "#diseño3d")


class GeneracionTextoError(Exception):
    pass


def _slug_hashtag(texto: str) -> str:
    normalizado = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]", "", normalizado.lower())


def generar_hashtags(categoria: str) -> list[str]:
    tags = list(HASHTAGS_BASE)
    extra = _slug_hashtag(categoria) if categoria else ""
    if extra and f"#{extra}" not in tags:
        tags.append(f"#{extra}")
    return tags


def generar_caption_template(titulo: str, descripcion: str, categoria: str) -> str:
    cuerpo = descripcion.strip() or f"Otro proyecto de {categoria.lower()} hecho a medida en nuestro taller."
    return f"✨ {titulo} ✨\n{cuerpo}\n¿Quieres uno así? Cotiza por WhatsApp o en llita3d.cl 🙌"


def generar_caption_portafolio(titulo: str, descripcion: str, categoria: str) -> str:
    """Pide a la IA un caption dinámico para Instagram/TikTok/Facebook sobre
    un trabajo del portafolio. Lanza GeneracionTextoError si la IA falla; el
    llamador debe caer a generar_caption_template() en ese caso."""
    prompt = (
        "Eres la community manager de Llita.3D, un taller chileno de impresión 3D personalizada "
        "(medallas, trofeos, llaveros, pins, merchandising). Escribe un caption corto y dinámico "
        "para Instagram/TikTok/Facebook sobre este trabajo recién terminado: tono cercano y "
        "profesional, 1-3 emojis, máximo 3 líneas, termina con un llamado a la acción breve para "
        "cotizar. No inventes datos que no se dieron. No agregues hashtags, se agregan aparte.\n\n"
        f"Título: {titulo}\nDescripción: {descripcion.strip() or 'sin descripción adicional'}\n"
        f"Categoría: {categoria}"
    )
    try:
        respuesta = httpx.post(
            f"{OPENAI_API_BASE}/chat/completions",
            headers={"Authorization": f"Bearer {settings.openai_api_key}"},
            json={
                "model": MODELO_TEXTO,
                "messages": [{"role": "user", "content": prompt}],
                "max_tokens": 220,
            },
            timeout=30,
        )
        respuesta.raise_for_status()
    except httpx.HTTPError as exc:
        raise GeneracionTextoError("No pudimos generar el caption con IA.") from exc
    try:
        return respuesta.json()["choices"][0]["message"]["content"].strip()
    except (KeyError, IndexError, TypeError) as exc:
        raise GeneracionTextoError("La IA no devolvió un caption.") from exc
