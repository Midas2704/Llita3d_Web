import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.config import settings
from app.db.base import get_db
from app.models.marca import ConfiguracionMarca, MedioHero
from app.models.rbac import RoleName
from app.schemas.marca import (
    ActualizarConfiguracionMarcaRequest,
    ActualizarImagenesHeroRequest,
    ActualizarPresentacionHeroRequest,
    ConfiguracionMarcaResponse,
    MedioHeroResponse,
    SeleccionarImagenHeroRequest,
)

router = APIRouter(prefix="/configuracion-marca", tags=["configuracion-marca"])

EXTENSIONES_PERMITIDAS = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/x-icon": ".ico",
    "image/vnd.microsoft.icon": ".ico",
}
#: El Hero admite además GIF animado (no así logo/logo-icon/favicon), con un
#: límite de tamaño mayor porque un GIF pesa bastante más que una foto.
EXTENSIONES_HERO = {**EXTENSIONES_PERMITIDAS, "image/gif": ".gif"}
TAMANO_MAXIMO_BYTES = 4 * 1024 * 1024
TAMANO_MAXIMO_GIF_BYTES = 15 * 1024 * 1024
MAXIMO_IMAGENES_HERO = 10
MAXIMO_MEDIOS_HERO_LISTADOS = 40

CAMPOS_IMAGEN = {
    "logo": "url_logo",
    "logo-icon": "url_logo_icon",
    "favicon": "url_favicon",
}

CAMPOS_HERO = {
    "desktop": ("hero_imagen_url", "hero_imagen_alt"),
    "mobile": ("hero_imagen_mobil_url", "hero_imagen_mobil_alt"),
}


def _directorio_imagenes() -> Path:
    directorio = Path(settings.upload_dir) / "marca"
    directorio.mkdir(parents=True, exist_ok=True)
    return directorio


async def _guardar_imagen(archivo: UploadFile, *, permitir_gif: bool = False) -> tuple[str, bool]:
    permitidas = EXTENSIONES_HERO if permitir_gif else EXTENSIONES_PERMITIDAS
    extension = permitidas.get(archivo.content_type or "")
    if extension is None:
        mensaje = (
            "Formato de imagen no soportado (solo JPG, PNG, WEBP, GIF o ICO)."
            if permitir_gif
            else "Formato de imagen no soportado (solo JPG, PNG, WEBP o ICO)."
        )
        raise HTTPException(status.HTTP_400_BAD_REQUEST, mensaje)

    es_gif = extension == ".gif"
    contenido = await archivo.read()
    limite = TAMANO_MAXIMO_GIF_BYTES if es_gif else TAMANO_MAXIMO_BYTES
    if len(contenido) > limite:
        limite_mb = limite // (1024 * 1024)
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, f"La imagen supera el tamaño máximo de {limite_mb} MB."
        )

    # Se guardan los bytes tal cual se recibieron, sin reprocesar ni
    # reescalar: así un GIF conserva todos sus fotogramas y animación, y un
    # PNG/WEBP conserva su transparencia.
    nombre = f"{uuid.uuid4()}{extension}"
    ruta = _directorio_imagenes() / nombre
    ruta.write_bytes(contenido)
    return f"/uploads/marca/{nombre}", es_gif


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


@router.get(
    "/hero/medios",
    response_model=list[MedioHeroResponse],
    dependencies=[Depends(require_roles(RoleName.SUPERADMIN))],
)
def listar_medios_hero(db: Session = Depends(get_db)) -> list[MedioHeroResponse]:
    """Historial de imágenes/GIF ya subidos para el Hero (desktop o móvil),
    para que el admin pueda volver a elegir una sin subirla de nuevo."""
    medios = db.scalars(
        select(MedioHero).order_by(MedioHero.creado_en.desc()).limit(MAXIMO_MEDIOS_HERO_LISTADOS)
    ).all()
    return [MedioHeroResponse.from_model(m) for m in medios]


@router.post(
    "/hero/subir",
    response_model=MedioHeroResponse,
    dependencies=[Depends(require_roles(RoleName.SUPERADMIN))],
)
async def subir_imagen_hero(
    imagen: UploadFile = File(...), db: Session = Depends(get_db)
) -> MedioHeroResponse:
    """Sube una imagen o GIF nuevo y lo agrega al historial de medios del
    Hero. No la asigna automáticamente: el admin la selecciona luego con
    PUT /hero (misma acción que elegir una ya existente)."""
    url, es_gif = await _guardar_imagen(imagen, permitir_gif=True)
    medio = MedioHero(
        id=str(uuid.uuid4()),
        url=url,
        alt=None,
        es_animado=es_gif,
        creado_en=datetime.now(timezone.utc),
    )
    db.add(medio)
    db.commit()
    db.refresh(medio)
    return MedioHeroResponse.from_model(medio)


@router.put(
    "/hero",
    response_model=ConfiguracionMarcaResponse,
    dependencies=[Depends(require_roles(RoleName.SUPERADMIN))],
)
def seleccionar_imagen_hero(
    payload: SeleccionarImagenHeroRequest, db: Session = Depends(get_db)
) -> ConfiguracionMarcaResponse:
    """Asigna o quita (url=None) la imagen de portada de escritorio/móvil.
    Quitar la selección no borra el archivo del historial de medios."""
    config = obtener_configuracion_marca(db)
    campo_url, campo_alt = CAMPOS_HERO[payload.variante]
    setattr(config, campo_url, payload.url)
    setattr(config, campo_alt, payload.alt if payload.url else None)
    db.commit()
    db.refresh(config)
    return ConfiguracionMarcaResponse.from_model(config)


@router.put(
    "/hero/presentacion",
    response_model=ConfiguracionMarcaResponse,
    dependencies=[Depends(require_roles(RoleName.SUPERADMIN))],
)
def actualizar_presentacion_hero(
    payload: ActualizarPresentacionHeroRequest, db: Session = Depends(get_db)
) -> ConfiguracionMarcaResponse:
    """Ajuste (contain/cover), posición y zoom de la imagen de portada."""
    config = obtener_configuracion_marca(db)
    config.hero_ajuste = payload.ajuste
    config.hero_posicion_x = payload.posicionX
    config.hero_posicion_y = payload.posicionY
    config.hero_zoom = payload.zoom
    db.commit()
    db.refresh(config)
    return ConfiguracionMarcaResponse.from_model(config)


@router.put(
    "/hero/legado",
    response_model=ConfiguracionMarcaResponse,
    dependencies=[Depends(require_roles(RoleName.SUPERADMIN))],
)
def reordenar_imagenes_hero_legado(
    payload: ActualizarImagenesHeroRequest, db: Session = Depends(get_db)
) -> ConfiguracionMarcaResponse:
    """Heredado del carrusel anterior (columna imagenes_hero); no lo usa el
    Hero actual, se deja solo para no romper datos existentes."""
    config = obtener_configuracion_marca(db)
    config.imagenes_hero = payload.imagenesHero
    db.commit()
    db.refresh(config)
    return ConfiguracionMarcaResponse.from_model(config)


# Nota: esta ruta dinámica debe registrarse después de todas las rutas
# literales bajo /hero y las de /logo,/logo-icon,/favicon — FastAPI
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
    url, _ = await _guardar_imagen(imagen)
    setattr(config, atributo, url)
    db.commit()
    db.refresh(config)
    return ConfiguracionMarcaResponse.from_model(config)
