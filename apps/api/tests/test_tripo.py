import pytest
from fastapi.testclient import TestClient

from app.core.config import settings
from app.core.rate_limit import tripo_limiter
from app.main import app

client = TestClient(app)

IMAGEN_PNG_1X1 = (
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
)


@pytest.fixture(autouse=True)
def _reset_estado(monkeypatch: pytest.MonkeyPatch) -> None:
    tripo_limiter.reset()
    monkeypatch.setattr(settings, "tripo_api_key", "")
    yield
    tripo_limiter.reset()


def test_estado_sin_api_key_no_disponible() -> None:
    respuesta = client.get("/api/v1/tripo/estado")
    assert respuesta.status_code == 200
    assert respuesta.json() == {"disponible": False, "intentosRestantes": 0}


def test_generar_desde_texto_sin_api_key_devuelve_503() -> None:
    respuesta = client.post("/api/v1/tripo/generar-desde-texto", json={"prompt": "Un llavero con mi logo"})
    assert respuesta.status_code == 503


def test_generar_desde_imagen_sin_api_key_devuelve_503() -> None:
    respuesta = client.post("/api/v1/tripo/generar-desde-imagen", json={"imagenBase64": IMAGEN_PNG_1X1})
    assert respuesta.status_code == 503


def test_generar_desde_texto_con_api_key(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "tripo_api_key", "TEST-key")
    monkeypatch.setattr(
        "app.api.v1.tripo.generar_modelo_desde_texto",
        lambda prompt: {
            "task_id": "abc123",
            "model_url": "https://cdn/modelo.glb",
            "thumbnail_url": "https://cdn/preview.png",
        },
    )

    respuesta = client.post(
        "/api/v1/tripo/generar-desde-texto", json={"prompt": "Un llavero con forma de gato"}
    )
    assert respuesta.status_code == 200, respuesta.text
    data = respuesta.json()
    assert data["taskId"] == "abc123"
    assert data["modelUrl"] == "https://cdn/modelo.glb"
    assert data["thumbnailUrl"] == "https://cdn/preview.png"
    assert data["intentosRestantes"] == 2


def test_generar_desde_imagen_con_api_key(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "tripo_api_key", "TEST-key")
    monkeypatch.setattr(
        "app.api.v1.tripo.generar_modelo_desde_imagen",
        lambda imagen: {"task_id": "abc123", "model_url": "https://cdn/modelo.glb", "thumbnail_url": None},
    )

    respuesta = client.post("/api/v1/tripo/generar-desde-imagen", json={"imagenBase64": IMAGEN_PNG_1X1})
    assert respuesta.status_code == 200, respuesta.text
    assert respuesta.json()["modelUrl"] == "https://cdn/modelo.glb"


def test_generar_desde_imagen_formato_no_soportado(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "tripo_api_key", "TEST-key")

    respuesta = client.post(
        "/api/v1/tripo/generar-desde-imagen", json={"imagenBase64": "data:application/pdf;base64,AAAA"}
    )
    assert respuesta.status_code == 400


def test_limite_de_tres_generaciones_por_ip(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "tripo_api_key", "TEST-key")
    monkeypatch.setattr(
        "app.api.v1.tripo.generar_modelo_desde_texto",
        lambda prompt: {"task_id": "abc123", "model_url": "https://cdn/modelo.glb", "thumbnail_url": None},
    )

    for _ in range(3):
        respuesta = client.post("/api/v1/tripo/generar-desde-texto", json={"prompt": "Un llavero"})
        assert respuesta.status_code == 200

    respuesta = client.post("/api/v1/tripo/generar-desde-texto", json={"prompt": "Un llavero"})
    assert respuesta.status_code == 429
