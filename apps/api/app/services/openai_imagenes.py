# ruff: noqa: E501 (prompts largos del sistema, no tiene sentido envolverlos a 110 columnas)
"""Generación de diseños gráficos 2D con IA para el cotizador (/cotizar).

Dos caminos, ambos puramente visuales/de referencia (no cotizan precio ni
plazo, solo adelantan parte del diseño antes de enviar la solicitud SOL-xxxx):

- "Crear desde cero": descripción + logo opcional -> imagen nueva con
  gpt-image-1 (generations si no hay logo, edits si hay logo de referencia).
- "Ya tengo imagen": foto de la pieza -> rediseño vectorial 2D con gpt-image-1
  (edits), usando la foto como referencia.

Los prompts del sistema viven en app.core.config.settings (variables de
entorno AI_PROMPT_CREAR_DISENO / AI_PROMPT_TRANSFORMAR_IMAGEN) y nunca se
exponen al frontend: este módulo solo corre en apps/api.

No se usa el SDK oficial de OpenAI (misma razón que
app/services/mercadopago.py: evitar una dependencia nueva, httpx ya está en
el proyecto).
"""
import base64

import httpx

from app.core.config import settings

OPENAI_API_BASE = "https://api.openai.com/v1"
MODELO_IMAGEN = "gpt-image-1"
TAMANO_IMAGEN = "1024x1024"

PROMPT_A_POR_DEFECTO = """CREACIÓN DE DISEÑO GRÁFICO VECTORIAL 2D PARA IMPRESIÓN 3D FDM

Crea un diseño gráfico original desde cero, utilizando como referencia la descripción proporcionada y/o los logotipos, imágenes de marca o elementos gráficos adjuntos.

IMPORTANTE: Los archivos adjuntos, si existen, son referencias de identidad visual, logotipos, tipografías, colores o elementos que deben incorporarse al nuevo diseño. NO son imágenes de productos que deban transformarse, copiarse o reconstruirse.

El objetivo es crear una composición gráfica nueva, diseñada específicamente para su posterior vectorización, modelado e impresión 3D mediante tecnología FDM.

1. Interpretación y creación del diseño

- Crear una composición original basándose en la descripción del usuario.
- Utilizar los logotipos adjuntos como elementos de referencia e integración, respetando su identidad visual.
- Incorporar los textos, nombres, categorías, fechas, símbolos y elementos solicitados.
- Diseñar todos los elementos como partes de una composición gráfica coherente.
- Mantener una jerarquía visual clara, equilibrada y legible.
- Priorizar diseños atractivos, reconocibles y visualmente contundentes.
- No limitarse a colocar elementos uno al lado del otro: integrarlos en un diseño unificado.
- No inventar nombres, textos, fechas, marcas ni información que no haya sido proporcionada.

Si se adjunta un logotipo, conservar sus características reconocibles, proporciones, tipografía y símbolos. Se permite adaptar su distribución o simplificar detalles menores únicamente cuando sea necesario para facilitar su fabricación, sin alterar su identidad.

2. Vista y perspectiva

- Mostrar únicamente la vista frontal, completamente perpendicular al diseño.
- Sin perspectiva, inclinación, rotación ni profundidad visual.
- Diseño completo, centrado y sin recortes.
- Fondo blanco puro y uniforme.
- Sin cintas, soportes externos, manos, superficies ni elementos ajenos al diseño.
- La composición debe ocupar adecuadamente el espacio disponible.

3. Colores completamente planos

- Utilizar exclusivamente colores sólidos, lisos, uniformes y opacos.
- Cada región debe tener un único color RGB uniforme en toda su superficie.
- Prohibido utilizar degradados, iluminación, sombras, reflejos, brillos, transparencias, texturas, efectos metálicos o efectos tridimensionales.
- No simular materiales, plástico, filamento ni líneas de impresión 3D.
- No utilizar variaciones de color para representar iluminación o volumen.
- Preferir contrastes marcados que permitan identificar fácilmente cada componente.

4. Representación de relieves y niveles

- Diseñar los elementos considerando que posteriormente podrán convertirse en diferentes alturas de extrusión.
- Si dos elementos superpuestos tienen el mismo color, diferenciarlos mediante tonos sólidos claramente distinguibles.
- Por ejemplo, una base negra con un relieve negro puede representarse mediante negro puro y gris oscuro.
- Si existen varios niveles de relieve, asignarles tonos planos diferenciados y límites definidos.
- Estas variaciones deben representar regiones geométricas independientes, nunca luces o sombras.
- Mantener una separación visual clara entre los distintos elementos del diseño.

5. Composición y legibilidad

- Priorizar una composición visual equilibrada y profesional.
- Los textos principales deben ser grandes, claros y fácilmente legibles.
- Los nombres, categorías y posiciones deben tener una jerarquía visual reconocible.
- Evitar tipografías excesivamente delgadas, ornamentales o difíciles de fabricar.
- Los logotipos deben integrarse naturalmente en la composición.
- Los símbolos y elementos decorativos deben tener un propósito visual y no saturar el diseño.
- Evitar detalles pequeños que no aporten significativamente al resultado.
- No sacrificar la legibilidad por incorporar demasiados elementos.

6. Preparación para impresión 3D FDM

Considerar las siguientes condiciones de fabricación:

- Boquilla de 0,4 mm.
- Priorizar contornos limpios, cerrados y claramente definidos.
- Evitar líneas excesivamente delgadas, detalles microscópicos y fragmentos innecesarios.
- Mantener letras y símbolos suficientemente gruesos.
- Evitar elementos estructurales desconectados o demasiado frágiles.
- Priorizar una paleta de hasta cuatro colores físicos de impresión, salvo que el usuario solicite más.
- Los tonos adicionales utilizados exclusivamente para distinguir niveles de relieve no necesariamente representan colores adicionales de filamento.
- Evitar espacios negativos demasiado estrechos.
- Diseñar pensando en piezas que puedan imprimirse de manera estable y con una separación de colores sencilla.

7. Resultado final

Entregar únicamente la imagen del diseño gráfico frontal.

- Sin vistas laterales o traseras.
- Sin cotas ni medidas.
- Sin fichas técnicas.
- Sin paletas externas.
- Sin explicaciones ni presentaciones comerciales.
- Alta resolución y bordes nítidos.
- Apariencia de ilustración vectorial plana, similar a un SVG compuesto por regiones de color sólido.

RESTRICCIÓN ABSOLUTA

El resultado debe ser un DISEÑO GRÁFICO 2D ORIGINAL CREADO DESDE CERO.

No debe parecer una fotografía, un render 3D, una simulación de un producto fabricado ni una transformación de una fotografía existente.

Debe parecer un archivo vectorial 2D listo para separar sus regiones por color y asignarles diferentes alturas de extrusión durante el modelado 3D.

Antes de entregar la imagen, verificar que:

- No existan sombras, degradados, brillos ni texturas.
- No existan variaciones tonales dentro de una misma región de color.
- Los textos estén correctamente escritos.
- Los elementos estén correctamente integrados.
- Los contornos sean claros y aptos para vectorización."""

PROMPT_B_POR_DEFECTO = """Transforma la imagen adjunta en un diseño gráfico 2D de estilo vectorial, preparado para su posterior vectorización, modelado e impresión 3D mediante tecnología FDM.

REQUISITOS OBLIGATORIOS

1. Vista y perspectiva

- Mostrar únicamente la vista frontal, completamente perpendicular al objeto.
- Sin perspectiva, inclinación, rotación ni profundidad visual.
- Objeto completo, centrado y sin recortes.
- Fondo blanco puro y uniforme.
- Eliminar cintas, soportes externos, manos, superficies y cualquier elemento ajeno al diseño original.

2. Colores completamente planos

- Utilizar exclusivamente colores sólidos, lisos, uniformes y opacos.
- Cada región debe tener un único color RGB uniforme en toda su superficie.
- Prohibido utilizar degradados, iluminación, sombras, reflejos, brillos, transparencias, texturas, efectos metálicos o efectos tridimensionales.
- No simular materiales, plástico, filamento ni líneas de impresión 3D.
- No utilizar variaciones de color para representar iluminación o volumen.

3. Representación de relieves y niveles

- Si dos elementos superpuestos tienen el mismo color original, diferenciarlos mediante tonos sólidos claramente distinguibles.
- Por ejemplo, una base negra con un relieve negro debe representarse mediante negro puro y gris oscuro.
- Si existen varios niveles de relieve, asignarles tonos planos diferenciados, con límites definidos.
- Estas variaciones de tono deben representar regiones geométricas independientes, nunca luces o sombras.
- Mantener cada nivel de relieve visualmente identificable para facilitar su separación durante la vectorización y el modelado 3D.

4. Fidelidad al diseño original

- Respetar la silueta, proporciones, composición, distribución, tipografía, textos, símbolos y colores originales.
- No inventar elementos decorativos.
- No modificar textos, nombres, fechas, categorías ni logotipos.
- Conservar las perforaciones, enganches y espacios negativos que formen parte del objeto.
- Simplificar únicamente los detalles que dificulten considerablemente la fabricación mediante impresión 3D.

5. Preparación para impresión 3D FDM

- Considerar una boquilla de 0,4 mm.
- Priorizar contornos limpios, cerrados y claramente definidos.
- Evitar líneas excesivamente delgadas, detalles microscópicos y fragmentos innecesarios.
- Mantener las letras legibles y suficientemente gruesas.
- Evitar elementos estructurales desconectados o demasiado frágiles.
- Priorizar una paleta de hasta cuatro colores físicos de impresión, salvo que el diseño requiera más.
- Los tonos adicionales utilizados exclusivamente para distinguir niveles de relieve no necesariamente representan colores adicionales de filamento.

6. Resultado final

- Entregar únicamente la imagen del diseño frontal.
- Sin vistas laterales o traseras.
- Sin cotas, medidas, fichas técnicas, paletas externas, explicaciones ni presentaciones comerciales.
- Alta resolución y bordes nítidos.
- Apariencia de ilustración vectorial plana, similar a un SVG compuesto por regiones de color sólido.

RESTRICCIÓN ABSOLUTA: El resultado no debe parecer una fotografía, un render 3D ni una simulación de un producto fabricado. Debe parecer un archivo vectorial 2D listo para separar sus regiones por color y asignarles alturas de extrusión.

Antes de entregar la imagen, verifica que no exista ninguna sombra, degradado, brillo, textura o variación tonal dentro de una misma región de color."""


class GeneracionIAError(Exception):
    pass


def _prompt_crear() -> str:
    return settings.ai_prompt_crear_diseno or PROMPT_A_POR_DEFECTO


def _prompt_transformar() -> str:
    return settings.ai_prompt_transformar_imagen or PROMPT_B_POR_DEFECTO


def _decodificar_data_url(data_url: str) -> tuple[bytes, str]:
    if not data_url.startswith("data:"):
        raise GeneracionIAError("Imagen inválida.")
    cabecera, _, datos = data_url.partition(",")
    mime = cabecera.removeprefix("data:").split(";")[0] or "image/png"
    try:
        return base64.b64decode(datos), mime
    except (ValueError, TypeError) as exc:
        raise GeneracionIAError("No pudimos leer la imagen.") from exc


def _primera_imagen_base64(data: dict) -> str:
    try:
        return data["data"][0]["b64_json"]
    except (KeyError, IndexError, TypeError) as exc:
        raise GeneracionIAError("El servicio de IA no devolvió una imagen.") from exc


def _generar(prompt: str) -> str:
    try:
        respuesta = httpx.post(
            f"{OPENAI_API_BASE}/images/generations",
            headers={"Authorization": f"Bearer {settings.openai_api_key}"},
            json={"model": MODELO_IMAGEN, "prompt": prompt, "size": TAMANO_IMAGEN, "n": 1},
            timeout=60,
        )
        respuesta.raise_for_status()
    except httpx.HTTPError as exc:
        raise GeneracionIAError("No pudimos generar el diseño. Intenta nuevamente.") from exc
    return _primera_imagen_base64(respuesta.json())


def _editar(prompt: str, imagenes: list[tuple[bytes, str]]) -> str:
    archivos = [
        ("image[]", (f"referencia-{i}.png", contenido, mime or "image/png"))
        for i, (contenido, mime) in enumerate(imagenes)
    ]
    try:
        respuesta = httpx.post(
            f"{OPENAI_API_BASE}/images/edits",
            headers={"Authorization": f"Bearer {settings.openai_api_key}"},
            data={"model": MODELO_IMAGEN, "prompt": prompt, "size": TAMANO_IMAGEN, "n": 1},
            files=archivos,
            timeout=60,
        )
        respuesta.raise_for_status()
    except httpx.HTTPError as exc:
        raise GeneracionIAError("No pudimos generar el diseño. Intenta nuevamente.") from exc
    return _primera_imagen_base64(respuesta.json())


def crear_diseno_desde_cero(descripcion: str, colores: str | None, logo_data_url: str | None) -> str:
    """Camino A: descripción + logo opcional -> imagen nueva. Devuelve PNG en base64 (sin prefijo data:)."""
    referencias = (
        "Se adjunta un logotipo de referencia de identidad visual (no transformar, solo integrar)."
        if logo_data_url
        else "Sin referencias adjuntas."
    )
    prompt = (
        f"{_prompt_crear()}\n\n"
        f"DESCRIPCIÓN DEL DISEÑO\n{descripcion.strip()}\n\n"
        f"Colores deseados: {colores.strip() if colores else 'a criterio del diseño'}.\n\n"
        f"REFERENCIAS ADJUNTAS\n{referencias}"
    )
    if logo_data_url:
        return _editar(prompt, [_decodificar_data_url(logo_data_url)])
    return _generar(prompt)


def transformar_imagen(imagen_data_url: str) -> str:
    """Camino B: foto de la pieza -> rediseño vectorial 2D. Devuelve PNG en base64 (sin prefijo data:)."""
    return _editar(_prompt_transformar(), [_decodificar_data_url(imagen_data_url)])
