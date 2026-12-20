from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str
    jwt_secret: str
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60
    seed_admin_password: str = "change_me_on_first_login"
    cors_allow_origins: str = "http://localhost:3000"
    upload_dir: str = "uploads"

    # --- Pasarelas de pago (E05 ampliado) ---
    # Vacío = la opción no aparece habilitada en el checkout ("Próximamente").
    mp_access_token: str = ""
    mp_webhook_secret: str = ""
    flow_api_key: str = ""
    # URL pública del frontend, usada para construir las URLs de retorno
    # (éxito/error/pendiente) que Mercado Pago muestra tras el pago.
    public_web_url: str = "http://localhost:3000"
    # URL pública de esta API, usada como notification_url del webhook de
    # Mercado Pago (debe ser alcanzable desde internet, no una IP interna).
    api_public_url: str = ""

    # --- Generador de diseño con IA (cotizador) ---
    # Vacío = los dos caminos (crear desde cero / ya tengo imagen) no
    # aparecen en /cotizar. Misma key que usa apps/web para el análisis de
    # imagen (OPENAI_API_KEY), compartida vía .env.
    openai_api_key: str = ""
    # Prompts del sistema, solo en el backend: nunca llegan al bundle del
    # cliente. Si Jefa no los configura en .env se usan los valores por
    # defecto (el texto exacto que definió para cada camino).
    ai_prompt_crear_diseno: str = ""
    ai_prompt_transformar_imagen: str = ""

    @property
    def cors_allow_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_allow_origins.split(",") if origin.strip()]

    @property
    def mercadopago_habilitado(self) -> bool:
        return bool(self.mp_access_token)

    @property
    def flow_habilitado(self) -> bool:
        return bool(self.flow_api_key)

    @property
    def ia_diseno_habilitada(self) -> bool:
        return bool(self.openai_api_key)

    # --- Email transaccional (recuperación de contraseña, etc.) ---
    # Vacío = no se envían correos reales: el link de recuperación se
    # devuelve en la respuesta JSON (modo desarrollo/prueba). Otro hilo
    # puede reemplazar este envío por un proveedor transaccional (p. ej.
    # Resend/Postmark) manteniendo la misma firma de enviar_email().
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = "no-responder@llita3d.cl"

    @property
    def email_habilitado(self) -> bool:
        return bool(self.smtp_host)


settings = Settings()
