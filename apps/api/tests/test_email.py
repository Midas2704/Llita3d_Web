import httpx
import pytest

from app.core.config import settings
from app.services import email as email_service


@pytest.fixture(autouse=True)
def _reset_settings(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "resend_api_key", "")
    monkeypatch.setattr(settings, "email_notificaciones", "")


def test_sin_api_key_no_llama_a_resend(monkeypatch: pytest.MonkeyPatch) -> None:
    llamado = {"veces": 0}
    monkeypatch.setattr(httpx, "post", lambda *a, **k: llamado.__setitem__("veces", llamado["veces"] + 1))

    email_service.enviar_bienvenida("cliente@example.com", "Cliente Test")

    assert llamado["veces"] == 0


def test_sin_destinatario_no_hace_nada(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "resend_api_key", "TEST-key")
    llamado = {"veces": 0}
    monkeypatch.setattr(httpx, "post", lambda *a, **k: llamado.__setitem__("veces", llamado["veces"] + 1))

    email_service._enviar("", "Asunto", "<p>hola</p>")
    email_service._enviar(None, "Asunto", "<p>hola</p>")

    assert llamado["veces"] == 0


def test_con_api_key_llama_a_resend_con_los_datos_correctos(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "resend_api_key", "TEST-key")
    capturado = {}

    class _RespuestaFalsa:
        def raise_for_status(self) -> None:
            return None

    def _post_falso(url: str, json: dict, headers: dict, timeout: int):
        capturado["url"] = url
        capturado["json"] = json
        capturado["headers"] = headers
        return _RespuestaFalsa()

    monkeypatch.setattr(httpx, "post", _post_falso)

    email_service.enviar_pedido_listo(
        "cliente@example.com", "Cliente Test", "SOL-20261220-ABCDE", "11111111-1111-1111-1111-111111111111"
    )

    assert capturado["url"] == "https://api.resend.com/emails"
    assert capturado["json"]["to"] == ["cliente@example.com"]
    assert "SOL-20261220-ABCDE" in capturado["json"]["html"]
    assert capturado["headers"]["Authorization"] == "Bearer TEST-key"


def test_fallo_de_red_no_propaga_excepcion(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "resend_api_key", "TEST-key")

    def _post_falla(*args, **kwargs):
        raise httpx.ConnectError("no hay red")

    monkeypatch.setattr(httpx, "post", _post_falla)

    # No debe lanzar: un email caído no puede tumbar el flujo que lo dispara.
    email_service.enviar_pago_confirmado(
        "cliente@example.com", "Cliente Test", "SOL-20261220-ABCDE", "11111111-1111-1111-1111-111111111111"
    )


def test_notificar_equipo_sin_correo_configurado_no_envia(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "resend_api_key", "TEST-key")
    monkeypatch.setattr(settings, "email_notificaciones", "")
    llamado = {"veces": 0}
    monkeypatch.setattr(httpx, "post", lambda *a, **k: llamado.__setitem__("veces", llamado["veces"] + 1))

    email_service.notificar_equipo_nueva_solicitud(
        "SOL-20261220-ABCDE", "SOLICITUD_COTIZACION", "Cliente", "c@example.com", "+56911112222"
    )

    assert llamado["veces"] == 0


def test_notificar_equipo_con_correo_configurado_envia(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "resend_api_key", "TEST-key")
    monkeypatch.setattr(settings, "email_notificaciones", "jefa@example.com")
    capturado = {}

    class _RespuestaFalsa:
        def raise_for_status(self) -> None:
            return None

    def _post_falso(url: str, json: dict, headers: dict, timeout: int):
        capturado["json"] = json
        return _RespuestaFalsa()

    monkeypatch.setattr(httpx, "post", _post_falso)

    email_service.notificar_equipo_pago_confirmado("SOL-20261220-ABCDE", "Cliente Test", 15000.0)

    assert capturado["json"]["to"] == ["jefa@example.com"]
    assert "15.000" in capturado["json"]["html"]
