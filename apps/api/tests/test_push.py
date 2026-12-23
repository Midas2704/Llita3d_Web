import httpx
import pytest

from app.services import push as push_service


class _Resultado:
    def __init__(self, tokens: list[str]) -> None:
        self._tokens = tokens

    def all(self):
        return self._tokens


class _DB:
    """Doble mínimo de Session: basta con lo que enviar_push usa."""

    def __init__(self, tokens: list[str]) -> None:
        self._tokens = tokens

    def scalars(self, _stmt):
        return _Resultado(self._tokens)


def test_sin_tokens_no_llama_a_expo(monkeypatch: pytest.MonkeyPatch) -> None:
    llamado = {"veces": 0}
    monkeypatch.setattr(httpx, "post", lambda *a, **k: llamado.__setitem__("veces", llamado["veces"] + 1))

    push_service.enviar_push(_DB([]), "Pedido nuevo", "SOL-1")

    assert llamado["veces"] == 0


def test_con_tokens_llama_a_expo_con_los_datos_correctos(monkeypatch: pytest.MonkeyPatch) -> None:
    capturado = {}

    class _RespuestaFalsa:
        def raise_for_status(self) -> None:
            return None

    def _post_falso(url, json, timeout):
        capturado["url"] = url
        capturado["json"] = json
        return _RespuestaFalsa()

    monkeypatch.setattr(httpx, "post", _post_falso)

    push_service.enviar_push(_DB(["ExponentPushToken[abc]"]), "Pedido nuevo", "SOL-1", data={"pedidoId": "x"})

    assert capturado["url"] == push_service.EXPO_PUSH_URL
    assert capturado["json"][0]["to"] == "ExponentPushToken[abc]"
    assert capturado["json"][0]["title"] == "Pedido nuevo"
    assert capturado["json"][0]["data"] == {"pedidoId": "x"}


def test_fallo_de_red_nunca_propaga(monkeypatch: pytest.MonkeyPatch) -> None:
    def _post_falla(*a, **k):
        raise httpx.ConnectError("sin red")

    monkeypatch.setattr(httpx, "post", _post_falla)

    push_service.enviar_push(_DB(["ExponentPushToken[abc]"]), "Pedido nuevo", "SOL-1")
