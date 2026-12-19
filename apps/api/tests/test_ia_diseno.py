import pytest
from fastapi.testclient import TestClient

from app.core.config import settings
from app.core.rate_limit import ia_diseno_limiter
from app.main import app

client = TestClient(app)

IMAGEN_PNG_1X1 = (
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
)


@pytest.fixture(autouse=True)
def _reset_estado(monkeypatch: pytest.MonkeyPatch) -> None:
    ia_diseno_limiter.reset()
    monkeypatch.setattr(settings, "openai_api_key", "")
    yield
    ia_diseno_limiter.reset()


def test_estado_sin_api_key_no_disponible() -> None:
    respuesta = client.get("/api/v1/ia-diseno/estado")
    assert respuesta.status_code == 200
    assert respuesta.json() == {"disponible": False, "intentosRestantes": 0}


def test_crear_sin_api_key_devuelve_503() -> None:
    respuesta = client.post("/api/v1/ia-diseno/crear", json={"descripcion": "Un llavero con mi logo"})
    assert respuesta.status_code == 503


def test_crear_diseno_desde_cero_con_api_key(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "openai_api_key", "TEST-key")
    monkeypatch.setattr(
        "app.api.v1.ia_diseno.crear_diseno_desde_cero",
        lambda descripcion, colores, logo: "YmFzZTY0",
    )

    respuesta = client.post(
        "/api/v1/ia-diseno/crear",
        json={"descripcion": "Un llavero con el logo de mi tienda", "colores": "azul y blanco"},
    )
    assert respuesta.status_code == 200, respuesta.text
    data = respuesta.json()
    assert data["imagenBase64"] == "YmFzZTY0"
    assert data["intentosRestantes"] == 2


def test_transformar_imagen_con_api_key(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "openai_api_key", "TEST-key")
    monkeypatch.setattr("app.api.v1.ia_diseno.transformar_imagen", lambda imagen: "YmFzZTY0")

    respuesta = client.post("/api/v1/ia-diseno/transformar", json={"imagenBase64": IMAGEN_PNG_1X1})
    assert respuesta.status_code == 200, respuesta.text
    assert respuesta.json()["imagenBase64"] == "YmFzZTY0"


def test_transformar_imagen_formato_no_soportado(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "openai_api_key", "TEST-key")

    respuesta = client.post(
        "/api/v1/ia-diseno/transformar", json={"imagenBase64": "data:application/pdf;base64,AAAA"}
    )
    assert respuesta.status_code == 400


def test_limite_de_tres_generaciones_por_ip(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "openai_api_key", "TEST-key")
    monkeypatch.setattr(
        "app.api.v1.ia_diseno.crear_diseno_desde_cero",
        lambda descripcion, colores, logo: "YmFzZTY0",
    )

    for _ in range(3):
        respuesta = client.post("/api/v1/ia-diseno/crear", json={"descripcion": "Un llavero"})
        assert respuesta.status_code == 200

    respuesta = client.post("/api/v1/ia-diseno/crear", json={"descripcion": "Un llavero"})
    assert respuesta.status_code == 429
