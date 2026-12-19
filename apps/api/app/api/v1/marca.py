import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.config import settings
from app.db.base import get_db
from app.models.marca import ConfiguracionMarca
from app.models.rbac import RoleName
from app.schemas.marca import (
    ActualizarConfiguracionMarcaRequest,
    ActualizarImagenesHeroRequest,
    ConfiguracionMarcaResponse,
)

router = APIRouter(prefix="/configuracion-marca", tags=["configuracion-marca"])

EXTENSIONES_PERMITIDAS = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/x-icon": ".ico",
    "image/vnd.microsoft.icon": ".ico",
}
TAMANO_MAXIMO_BYTES = 4 * 1024 * 1024
MAXIMO_IMAGENES_HERO = 10

CAMPOS_IMAGEN = {
    "logo": "url_logo",
    "logo-icon": "url_logo_icon",
    "favicon": "url_favicon",
}


def _directorio_imagenes() -> Path:
    directorio = Path(settings.upload_dir) / "marca"
    directorio.mkdir(parents=True, exist_ok=True)
    return directorio


async def _guardar_imagen(archivo: UploadFile) -> str:
    extension = EXTENSIONES_PERMITIDAS.get(archivo.content_type or "")
    if extension is None:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Formato de imagen no soportado (solo JPG, PNG, WEBP o ICO).",
        )
    contenido = await archivo.read()
    if len(contenido) > TAMANO_MAXIMO_BYTES:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "La imagen supera el tamaño máximo de 4 MB.")

    nombre = f"{uuid.uuid4()}{extension}"
    ruta = _directorio_imagenes() / nombre
    ruta.write_bytes(contenido)
    return f"/uploads/marca/{nombre}"


def obtener_configuracion_marca(db: Session) -> ConfiguracionMarca:
    config = db.get(ConfiguracionMarca, "global")
    if config is None:
        config = ConfiguracionMarca(id="global")
        db.add(config)
        db.commit()
        db.refresh(config)
    return config


@router.get("", response_model=ConfiguracionMarcaResponse)
def obtener(db: Session = Depends(get_db)) -> ConfiguracionMarcaResponse:
    """Pública: el frontend la consulta en cada carga para pintar logo/colores/textos."""
    return ConfiguracionMarcaResponse.from_model(obtener_configuracion_marca(db))


@router.put(
    "",
    response_model=ConfiguracionMarcaResponse,
    dependencies=[Depends(require_roles(RoleName.SUPERADMIN))],
)
def actualizar(
    payload: ActualizarConfiguracionMarcaRequest, db: Session = Depends(get_db)
) -> ConfiguracionMarcaResponse:
    config = obtener_configuracion_marca(db)
    datos = payload.model_dump(exclude_unset=True)
    campo_por_clave = {
        "nombreNegocio": "nombre_negocio",
        "slogan": "slogan",
        "whatsapp": "whatsapp",
        "colorPrimario": "color_primario",
        "colorAcento": "color_acento",
        "redesSociales": "redes_sociales",
    }
    for clave, valor in datos.items():
        setattr(config, campo_por_clave[clave], valor)
    db.commit()
    db.refresh(config)
    return ConfiguracionMarcaResponse.from_model(config)


@router.post(
    "/hero",
    response_model=ConfiguracionMarcaResponse,
    dependencies=[Depends(require_roles(RoleName.SUPERADMIN))],
)
async def agregar_imagen_hero(
    imagen: UploadFile = File(...), db: Session = Depends(get_db)
) -> ConfiguracionMarcaResponse:
    """Sube una foto promocional y la agrega al final del carrusel del Hero."""
    config = obtener_configuracion_marca(db)
    actuales = list(config.imagenes_hero or [])
    if len(actuales) >= MAXIMO_IMAGENES_HERO:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            f"Se permite un máximo de {MAXIMO_IMAGENES_HERO} fotos en el Hero.",
        )
    nueva_url = await _guardar_imagen(imagen)
    config.imagenes_hero = [*actuales, nueva_url]
    db.commit()
    db.refresh(config)
    return ConfiguracionMarcaResponse.from_model(config)


@router.put(
    "/hero",
    response_model=ConfiguracionMarcaResponse,
    dependencies=[Depends(require_roles(RoleName.SUPERADMIN))],
)
def reordenar_imagenes_hero(
    payload: ActualizarImagenesHeroRequest, db: Session = Depends(get_db)
) -> ConfiguracionMarcaResponse:
    """Reemplaza el orden/listado completo (reordenar o eliminar fotos del Hero)."""
    config = obtener_configuracion_marca(db)
    config.imagenes_hero = payload.imagenesHero
    db.commit()
    db.refresh(config)
    return ConfiguracionMarcaResponse.from_model(config)


# Nota: esta ruta dinámica debe registrarse después de "/hero" — FastAPI
# resuelve las rutas en orden de registro y "/{campo}" capturaría "hero"
# si se definiera antes.
@router.put(
    "/{campo}",
    response_model=ConfiguracionMarcaResponse,
    dependencies=[Depends(require_roles(RoleName.SUPERADMIN))],
)
async def actualizar_imagen(
    campo: str, imagen: UploadFile = File(...), db: Session = Depends(get_db)
) -> ConfiguracionMarcaResponse:
    atributo = CAMPOS_IMAGEN.get(campo)
    if atributo is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Imagen de marca no reconocida")
    config = obtener_configuracion_marca(db)
    setattr(config, atributo, await _guardar_imagen(imagen))
    db.commit()
    db.refresh(config)
    return ConfiguracionMarcaResponse.from_model(config)
