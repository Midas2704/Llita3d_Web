import httpx
import pytest

from app.core.config import settings
from app.services import whatsapp as whatsapp_service


@pytest.fixture(autouse=True)
def _reset_settings(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "whatsapp_token", "")
    monkeypatch.setattr(settings, "whatsapp_phone_number_id", "")


def test_sin_credenciales_no_llama_a_meta(monkeypatch: pytest.MonkeyPatch) -> None:
    llamado = {"veces": 0}
    monkeypatch.setattr(httpx, "post", lambda *a, **k: llamado.__setitem__("veces", llamado["veces"] + 1))

    whatsapp_service.enviar_whatsapp_pedido_listo("+56 9 1234 5678", "Cliente Test", "SOL-20261220-ABCDE")

    assert llamado["veces"] == 0


def test_sin_telefono_no_hace_nada(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "whatsapp_token", "TEST-token")
    monkeypatch.setattr(settings, "whatsapp_phone_number_id", "123456")
    llamado = {"veces": 0}
    monkeypatch.setattr(httpx, "post", lambda *a, **k: llamado.__setitem__("veces", llamado["veces"] + 1))

    whatsapp_service._enviar("", "mensaje")
    whatsapp_service._enviar(None, "mensaje")

    assert llamado["veces"] == 0


@pytest.mark.parametrize(
    ("entrada", "esperado"),
    [
        ("+56 9 1234 5678", "56912345678"),
        ("912345678", "56912345678"),
        ("56912345678", "56912345678"),
        ("", None),
    ],
)
def test_formatear_telefono(entrada: str, esperado: str | None) -> None:
    assert whatsapp_service._formatear_telefono(entrada) == esperado


def test_con_credenciales_llama_a_la_cloud_api_con_los_datos_correctos(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(settings, "whatsapp_token", "TEST-token")
    monkeypatch.setattr(settings, "whatsapp_phone_number_id", "123456")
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

    whatsapp_service.enviar_whatsapp_pago_confirmado("+56 9 1234 5678", "Cliente Test", "SOL-20261220-ABCDE")

    assert capturado["url"] == "https://graph.facebook.com/v21.0/123456/messages"
    assert capturado["json"]["to"] == "56912345678"
    assert capturado["json"]["messaging_product"] == "whatsapp"
    assert "SOL-20261220-ABCDE" in capturado["json"]["text"]["body"]
    assert capturado["headers"]["Authorization"] == "Bearer TEST-token"


def test_fallo_de_red_no_propaga_excepcion(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "whatsapp_token", "TEST-token")
    monkeypatch.setattr(settings, "whatsapp_phone_number_id", "123456")

    def _post_falla(*args, **kwargs):
        raise httpx.ConnectError("no hay red")

    monkeypatch.setattr(httpx, "post", _post_falla)

    # No debe lanzar: un WhatsApp caído no puede tumbar el flujo que lo dispara.
    whatsapp_service.enviar_whatsapp_en_produccion("+56912345678", "Cliente Test", "SOL-20261220-ABCDE")


def test_envio_en_camino_incluye_transportista_y_tracking(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "whatsapp_token", "TEST-token")
    monkeypatch.setattr(settings, "whatsapp_phone_number_id", "123456")
    capturado = {}

    class _RespuestaFalsa:
        def raise_for_status(self) -> None:
            return None

    def _post_falso(url: str, json: dict, headers: dict, timeout: int):
        capturado["json"] = json
        return _RespuestaFalsa()

    monkeypatch.setattr(httpx, "post", _post_falso)

    whatsapp_service.enviar_whatsapp_envio_en_camino(
        "+56912345678", "Cliente Test", "SOL-20261220-ABCDE", "Chilexpress", "ABC123"
    )

    assert "Chilexpress" in capturado["json"]["text"]["body"]
    assert "ABC123" in capturado["json"]["text"]["body"]
