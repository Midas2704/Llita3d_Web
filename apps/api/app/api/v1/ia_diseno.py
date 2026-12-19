"""Generador de diseño con IA para el cotizador (/cotizar): dos caminos
opcionales ("crear desde cero" y "ya tengo imagen") que ayudan a adelantar
parte del diseño antes de enviar la solicitud. No cotizan precio ni plazo.
"""
from fastapi import APIRouter, HTTPException, Request, status

from app.core.config import settings
from app.core.rate_limit import client_ip, ia_diseno_limiter
from app.schemas.ia_diseno import (
    CrearDisenoIARequest,
    DisenoIAResponse,
    EstadoIADisenoResponse,
    TransformarImagenIARequest,
)
from app.services.openai_imagenes import (
    GeneracionIAError,
    crear_diseno_desde_cero,
    transformar_imagen,
)

router = APIRouter(prefix="/ia-diseno", tags=["ia-diseno"])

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


@router.get("/estado", response_model=EstadoIADisenoResponse)
def estado(request: Request) -> EstadoIADisenoResponse:
    disponible = settings.ia_diseno_habilitada
    ip = client_ip(request)
    return EstadoIADisenoResponse(
        disponible=disponible,
        intentosRestantes=ia_diseno_limiter.restantes(ip) if disponible else 0,
    )


@router.post("/crear", response_model=DisenoIAResponse)
def crear(payload: CrearDisenoIARequest, request: Request) -> DisenoIAResponse:
    if not settings.ia_diseno_habilitada:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE, "El generador de diseño con IA no está disponible."
        )
    if payload.logoBase64:
        _validar_imagen(payload.logoBase64)

    ip = client_ip(request)
    ia_diseno_limiter.consumir(ip)
    try:
        imagen = crear_diseno_desde_cero(payload.descripcion, payload.colores, payload.logoBase64)
    except GeneracionIAError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(exc)) from exc
    return DisenoIAResponse(imagenBase64=imagen, intentosRestantes=ia_diseno_limiter.restantes(ip))


@router.post("/transformar", response_model=DisenoIAResponse)
def transformar(payload: TransformarImagenIARequest, request: Request) -> DisenoIAResponse:
    if not settings.ia_diseno_habilitada:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE, "El generador de diseño con IA no está disponible."
        )
    _validar_imagen(payload.imagenBase64)

    ip = client_ip(request)
    ia_diseno_limiter.consumir(ip)
    try:
        imagen = transformar_imagen(payload.imagenBase64)
    except GeneracionIAError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(exc)) from exc
    return DisenoIAResponse(imagenBase64=imagen, intentosRestantes=ia_diseno_limiter.restantes(ip))
