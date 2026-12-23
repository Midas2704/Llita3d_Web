"""Generador de modelo 3D con Tripo para el cotizador (/cotizar): imagen de
referencia o prompt de texto -> modelo 3D que se adjunta a la solicitud.
Mismo patrón que ia_diseno.py (flag por API key, rate limit por IP, sin
autenticación: es parte del cotizador público).
"""
from fastapi import APIRouter, HTTPException, Request, status

from app.core.config import settings
from app.core.rate_limit import client_ip, tripo_limiter
from app.schemas.tripo import (
    EstadoTripoResponse,
    GenerarModeloImagenRequest,
    GenerarModeloTextoRequest,
    ModeloTripoResponse,
)
from app.services.tripo import (
    GeneracionModeloError,
    generar_modelo_desde_imagen,
    generar_modelo_desde_texto,
)

router = APIRouter(prefix="/tripo", tags=["tripo"])

TIPOS_PERMITIDOS = ("image/png", "image/jpeg", "image/webp")
TAMANO_MAXIMO_BYTES = 8 * 1024 * 1024


def _validar_imagen(data_url: str) -> None:
    if not data_url.startswith("data:") or ";base64," not in data_url:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Adjunta una imagen válida.")
    mime = data_url[len("data:") : data_url.index(";base64,")]
    if mime not in TIPOS_PERMITIDOS:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "Formato de imagen no soportado (usa JPG, PNG o WEBP)."
        )
    if len(data_url) > TAMANO_MAXIMO_BYTES:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "La imagen es demasiado grande (máximo 8MB).")


@router.get("/estado", response_model=EstadoTripoResponse)
def estado(request: Request) -> EstadoTripoResponse:
    disponible = settings.tripo_habilitada
    ip = client_ip(request)
    return EstadoTripoResponse(
        disponible=disponible,
        intentosRestantes=tripo_limiter.restantes(ip) if disponible else 0,
    )


@router.post("/generar-desde-imagen", response_model=ModeloTripoResponse)
def generar_desde_imagen(payload: GenerarModeloImagenRequest, request: Request) -> ModeloTripoResponse:
    if not settings.tripo_habilitada:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE, "El generador de modelos 3D no está disponible."
        )
    _validar_imagen(payload.imagenBase64)

    ip = client_ip(request)
    tripo_limiter.consumir(ip)
    try:
        resultado = generar_modelo_desde_imagen(payload.imagenBase64)
    except GeneracionModeloError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(exc)) from exc
    return ModeloTripoResponse(
        taskId=resultado["task_id"],
        modelUrl=resultado["model_url"],
        thumbnailUrl=resultado.get("thumbnail_url"),
        intentosRestantes=tripo_limiter.restantes(ip),
    )


@router.post("/generar-desde-texto", response_model=ModeloTripoResponse)
def generar_desde_texto(payload: GenerarModeloTextoRequest, request: Request) -> ModeloTripoResponse:
    if not settings.tripo_habilitada:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE, "El generador de modelos 3D no está disponible."
        )

    ip = client_ip(request)
    tripo_limiter.consumir(ip)
    try:
        resultado = generar_modelo_desde_texto(payload.prompt)
    except GeneracionModeloError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(exc)) from exc
    return ModeloTripoResponse(
        taskId=resultado["task_id"],
        modelUrl=resultado["model_url"],
        thumbnailUrl=resultado.get("thumbnail_url"),
        intentosRestantes=tripo_limiter.restantes(ip),
    )
