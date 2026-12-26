import io
import os

from fastapi.testclient import TestClient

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


def _crear_evento(headers: dict, titulo: str = "Expo Maker 2026", tipo: str = "PROXIMO") -> dict:
    response = client.post(
        "/api/v1/eventos/admin",
        headers=headers,
        json={
            "titulo": titulo,
            "descripcion": "Feria de tecnología y makers",
            "tipo": tipo,
            "fechaInicio": "2026-12-30",
            "lugar": "Espacio Riesco, Santiago",
            "visible": True,
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


def test_requiere_autenticacion_para_listar_admin() -> None:
    response = client.get("/api/v1/eventos/admin")
    assert response.status_code == 401


def test_crear_y_listar_publico() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    creado = _crear_evento(headers)
    assert creado["tipo"] == "PROXIMO"
    assert creado["galeria"] == []

    publico = client.get("/api/v1/eventos/publicos")
    assert publico.status_code == 200
    assert any(e["id"] == creado["id"] for e in publico.json())

    detalle = client.get(f"/api/v1/eventos/publicos/{creado['id']}")
    assert detalle.status_code == 200
    assert detalle.json()["titulo"] == "Expo Maker 2026"


def test_oculto_no_aparece_en_publico() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    creado = _crear_evento(headers, titulo="Evento oculto", tipo="PASADO")

    actualizado = client.put(
        f"/api/v1/eventos/admin/{creado['id']}", headers=headers, json={"visible": False}
    )
    assert actualizado.status_code == 200
    assert actualizado.json()["visible"] is False

    publico = client.get("/api/v1/eventos/publicos")
    assert all(e["id"] != creado["id"] for e in publico.json())

    detalle = client.get(f"/api/v1/eventos/publicos/{creado['id']}")
    assert detalle.status_code == 404


def test_subir_foto_portada_y_galeria() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    creado = _crear_evento(headers, titulo="Feria con fotos")

    portada = client.post(
        f"/api/v1/eventos/admin/{creado['id']}/foto-portada",
        headers=headers,
        files={"foto": ("portada.jpg", io.BytesIO(IMAGEN_JPEG_1X1), "image/jpeg")},
    )
    assert portada.status_code == 200
    assert portada.json()["fotoPortadaUrl"].startswith("/uploads/eventos/")

    galeria = client.post(
        f"/api/v1/eventos/admin/{creado['id']}/galeria",
        headers=headers,
        files={"foto": ("extra.jpg", io.BytesIO(IMAGEN_JPEG_1X1), "image/jpeg")},
    )
    assert galeria.status_code == 200
    assert len(galeria.json()["galeria"]) == 1


def test_reordenar_y_eliminar() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    primero = _crear_evento(headers, titulo="Evento A")
    segundo = _crear_evento(headers, titulo="Evento B")

    respuesta = client.patch(
        "/api/v1/eventos/admin/orden",
        headers=headers,
        json={"items": [{"id": primero["id"], "orden": 99}, {"id": segundo["id"], "orden": 1}]},
    )
    assert respuesta.status_code == 200
    posiciones = {e["id"]: i for i, e in enumerate(respuesta.json())}
    assert posiciones[segundo["id"]] < posiciones[primero["id"]]

    eliminado = client.delete(f"/api/v1/eventos/admin/{primero['id']}", headers=headers)
    assert eliminado.status_code == 204
