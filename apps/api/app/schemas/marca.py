import re
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator

PATRON_HEX = re.compile(r"^#[0-9A-Fa-f]{6}$")

AJUSTES_PERMITIDOS = {"contain", "cover"}


class ConfiguracionMarcaResponse(BaseModel):
    nombreNegocio: str
    slogan: str
    whatsapp: str
    colorPrimario: str
    colorAcento: str
    urlLogo: str | None
    urlLogoIcon: str | None
    urlFavicon: str | None
    redesSociales: dict[str, str]
    imagenesHero: list[str]
    heroImagenUrl: str | None
    heroImagenAlt: str | None
    heroImagenMobilUrl: str | None
    heroImagenMobilAlt: str | None
    heroAjuste: str
    heroPosicionX: int
    heroPosicionY: int
    heroZoom: int

    @classmethod
    def from_model(cls, config) -> "ConfiguracionMarcaResponse":
        return cls(
            nombreNegocio=config.nombre_negocio,
            slogan=config.slogan,
            whatsapp=config.whatsapp,
            colorPrimario=config.color_primario,
            colorAcento=config.color_acento,
            urlLogo=config.url_logo,
            urlLogoIcon=config.url_logo_icon,
            urlFavicon=config.url_favicon,
            redesSociales=config.redes_sociales or {},
            imagenesHero=config.imagenes_hero or [],
            heroImagenUrl=config.hero_imagen_url,
            heroImagenAlt=config.hero_imagen_alt,
            heroImagenMobilUrl=config.hero_imagen_mobil_url,
            heroImagenMobilAlt=config.hero_imagen_mobil_alt,
            heroAjuste=config.hero_ajuste,
            heroPosicionX=config.hero_posicion_x,
            heroPosicionY=config.hero_posicion_y,
            heroZoom=config.hero_zoom,
        )


class ActualizarConfiguracionMarcaRequest(BaseModel):
    nombreNegocio: str | None = Field(default=None, min_length=1, max_length=120)
    slogan: str | None = Field(default=None, min_length=1, max_length=300)
    whatsapp: str | None = Field(default=None, min_length=6, max_length=20)
    colorPrimario: str | None = None
    colorAcento: str | None = None
    redesSociales: dict[str, str] | None = None

    @field_validator("colorPrimario", "colorAcento")
    @classmethod
    def validar_hex(cls, valor: str | None) -> str | None:
        if valor is not None and not PATRON_HEX.match(valor):
            raise ValueError("El color debe ser un hex válido, por ejemplo #2F8AF9.")
        return valor


class ActualizarImagenesHeroRequest(BaseModel):
    """Heredado del carrusel anterior; se mantiene solo por compatibilidad
    con datos existentes en imagenes_hero, no se usa en el Hero nuevo."""

    imagenesHero: list[str] = Field(default_factory=list, max_length=10)


class MedioHeroResponse(BaseModel):
    id: str
    url: str
    alt: str | None
    esAnimado: bool
    creadoEn: datetime

    @classmethod
    def from_model(cls, medio) -> "MedioHeroResponse":
        return cls(
            id=medio.id,
            url=medio.url,
            alt=medio.alt,
            esAnimado=medio.es_animado,
            creadoEn=medio.creado_en,
        )


class SeleccionarImagenHeroRequest(BaseModel):
    """Asigna (o quita, con url=None) la imagen de portada de escritorio o
    móvil a partir de una URL ya existente en el sistema (subida nueva,
    historial de medios del Hero, catálogo o portafolio) — nunca duplica el
    archivo, solo guarda la referencia."""

    variante: Literal["desktop", "mobile"]
    url: str | None = Field(default=None, max_length=500)
    alt: str | None = Field(default=None, max_length=200)


class ActualizarPresentacionHeroRequest(BaseModel):
    ajuste: Literal["contain", "cover"]
    posicionX: int = Field(ge=0, le=100)
    posicionY: int = Field(ge=0, le=100)
    zoom: int = Field(ge=100, le=150)
