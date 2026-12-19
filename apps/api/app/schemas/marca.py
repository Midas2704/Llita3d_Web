import re

from pydantic import BaseModel, Field, field_validator

PATRON_HEX = re.compile(r"^#[0-9A-Fa-f]{6}$")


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
    imagenesHero: list[str] = Field(default_factory=list, max_length=10)
