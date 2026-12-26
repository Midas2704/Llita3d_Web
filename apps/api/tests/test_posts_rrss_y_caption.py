import io
import os

import pytest
from fastapi.testclient import TestClient

from app.core.config import settings
from app.main import app

client = TestClient(app)

IMAGEN_JPEG_1X1 = bytes.fromhex("ffd8ffe000104a46494600010100000100010000ffd9").ljust(64, b"\x00")


def _admin_token() -> str:
    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "admin@llita3d.cl",
            "password": os.environ.get("SEED_ADMIN_PASSWORD", "change_me_on_first_login"),
        },
    )
    assert response.status_code == 200
    return response.json()["access_token"]


def _crear_trabajo_portafolio(headers: dict) -> dict:
    archivo = io.BytesIO(IMAGEN_JPEG_1X1)
    response = client.post(
        "/api/v1/portafolio",
        headers=headers,
        data={
            "titulo": "Medalla maratón personalizada",
            "descripcion": "Medalla con logo del club.",
            "categoria": "medallas",
            "visible": "true",
        },
        files={"imagen": ("foto.jpg", archivo, "image/jpeg")},
    )
    assert response.status_code == 201, response.text
    return response.json()


@pytest.fixture(autouse=True)
def _sin_openai_key(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "openai_api_key", "")


def test_generar_caption_sin_api_key_usa_template() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    trabajo = _crear_trabajo_portafolio(headers)

    respuesta = client.post(f"/api/v1/portafolio/{trabajo['id']}/generar-caption", headers=headers)
    assert respuesta.status_code == 200, respuesta.text
    data = respuesta.json()
    assert data["generadoConIA"] is False
    assert "Medalla maratón personalizada" in data["caption"]
    assert "#impresion3d" in data["caption"]
    assert "#llita3d" in data["caption"]


def test_generar_caption_con_api_key_usa_ia(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "openai_api_key", "TEST-key")
    monkeypatch.setattr(
        "app.api.v1.portafolio.openai_texto.generar_caption_portafolio",
        lambda titulo, descripcion, categoria: "Caption generado por IA 🙌",
    )
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    trabajo = _crear_trabajo_portafolio(headers)

    respuesta = client.post(f"/api/v1/portafolio/{trabajo['id']}/generar-caption", headers=headers)
    assert respuesta.status_code == 200, respuesta.text
    data = respuesta.json()
    assert data["generadoConIA"] is True
    assert "Caption generado por IA" in data["caption"]


def test_generar_caption_con_api_key_cae_a_template_si_ia_falla(monkeypatch: pytest.MonkeyPatch) -> None:
    from app.services.openai_texto import GeneracionTextoError

    monkeypatch.setattr(settings, "openai_api_key", "TEST-key")

    def _falla(*_args, **_kwargs):
        raise GeneracionTextoError("boom")

    monkeypatch.setattr("app.api.v1.portafolio.openai_texto.generar_caption_portafolio", _falla)
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    trabajo = _crear_trabajo_portafolio(headers)

    respuesta = client.post(f"/api/v1/portafolio/{trabajo['id']}/generar-caption", headers=headers)
    assert respuesta.status_code == 200, respuesta.text
    assert respuesta.json()["generadoConIA"] is False


def test_crud_posts_rrss() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}

    creado = client.post(
        "/api/v1/marketing/posts-rrss",
        headers=headers,
        json={
            "fechaProgramada": "2026-12-25T12:00:00+00:00",
            "redSocial": "INSTAGRAM",
            "texto": "Feliz Navidad desde Llita.3D 🎄",
        },
    )
    assert creado.status_code == 201, creado.text
    post = creado.json()
    assert post["estado"] == "BORRADOR"
    assert post["redSocial"] == "INSTAGRAM"

    listado = client.get("/api/v1/marketing/posts-rrss", headers=headers)
    assert listado.status_code == 200
    assert any(p["id"] == post["id"] for p in listado.json())

    actualizado = client.patch(
        f"/api/v1/marketing/posts-rrss/{post['id']}",
        headers=headers,
        json={"texto": "Feliz Navidad desde Llita.3D 🎄🎁", "estado": "PROGRAMADO"},
    )
    assert actualizado.status_code == 200, actualizado.text
    assert actualizado.json()["estado"] == "PROGRAMADO"

    eliminado = client.delete(f"/api/v1/marketing/posts-rrss/{post['id']}", headers=headers)
    assert eliminado.status_code == 204


def test_pendientes_hoy_y_enviar_recordatorio(monkeypatch: pytest.MonkeyPatch) -> None:
    from datetime import datetime, timezone

    headers = {"Authorization": f"Bearer {_admin_token()}"}
    hoy = datetime.now(timezone.utc).replace(hour=15, minute=0, second=0, microsecond=0)

    creado = client.post(
        "/api/v1/marketing/posts-rrss",
        headers=headers,
        json={
            "fechaProgramada": hoy.isoformat(),
            "redSocial": "TODAS",
            "texto": "Hoy toca publicar esto.",
        },
    )
    assert creado.status_code == 201, creado.text
    post_id = creado.json()["id"]

    pendientes = client.get("/api/v1/marketing/posts-rrss/pendientes-hoy", headers=headers)
    assert pendientes.status_code == 200
    assert any(p["id"] == post_id for p in pendientes.json())

    llamadas = []
    monkeypatch.setattr(
        "app.api.v1.marketing.email.notificar_recordatorio_post_rrss",
        lambda *args: llamadas.append(args),
    )

    enviado = client.post(f"/api/v1/marketing/posts-rrss/{post_id}/enviar-recordatorio", headers=headers)
    assert enviado.status_code == 200, enviado.text
    assert enviado.json() == {"enviado": True}
    assert len(llamadas) == 1

    actualizado = client.get("/api/v1/marketing/posts-rrss", headers=headers)
    post = next(p for p in actualizado.json() if p["id"] == post_id)
    assert post["estado"] == "PROGRAMADO"

    client.delete(f"/api/v1/marketing/posts-rrss/{post_id}", headers=headers)


def test_subir_foto_post_rrss() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    archivo = io.BytesIO(IMAGEN_JPEG_1X1)
    respuesta = client.post(
        "/api/v1/marketing/posts-rrss/subir-foto",
        headers=headers,
        files={"imagen": ("foto.jpg", archivo, "image/jpeg")},
    )
    assert respuesta.status_code == 200, respuesta.text
    assert respuesta.json()["fotoUrl"].startswith("/uploads/posts-rrss/")
