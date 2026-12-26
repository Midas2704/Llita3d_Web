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

    # --- Emails transaccionales (Resend) ---
    # Vacío = los emails solo se loguean en consola, no se bloquea ningún
    # flujo (registro, cotización, pago, etc) por falta de credenciales.
    resend_api_key: str = ""
    email_from: str = "Llita.3D <notificaciones@llita3d.cl>"
    # Correo de la dueña/equipo donde llegan las notificaciones internas
    # (nueva solicitud, pago confirmado). Vacío = no se envía ninguna.
    email_notificaciones: str = ""

    # --- Notificaciones push del navegador (PWA, Web Push) ---
    # Vacío = el botón "Activar notificaciones" no aparece en /mi-cuenta y
    # enviar_push_cliente() solo loguea en consola. Generar el par con:
    # python -c "from py_vapid import Vapid01; v=Vapid01(); v.generate_keys();
    # print(v.private_pem()); print(v.public_pem())" (viene con pywebpush) o
    # `npx web-push generate-vapid-keys`.
    vapid_private_key: str = ""
    vapid_public_key: str = ""
    # Contacto obligatorio del estándar VAPID (mailto: o https:), para que
    # los navegadores puedan contactar al remitente si hay abuso.
    vapid_claims_sub: str = "mailto:contacto@llita3d.cl"

    @property
    def push_habilitado(self) -> bool:
        return bool(self.vapid_private_key and self.vapid_public_key)

    # --- Notificaciones por WhatsApp (Meta WhatsApp Business Cloud API) ---
    # Vacío = las notificaciones solo se loguean en consola, no se bloquea
    # ningún flujo por falta de credenciales (mismo patrón que Resend).
    whatsapp_token: str = ""
    whatsapp_phone_number_id: str = ""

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

    @property
    def email_habilitado(self) -> bool:
        return bool(self.resend_api_key)


settings = Settings()
