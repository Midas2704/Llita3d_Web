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


def _crear_miembro(headers: dict, nombre: str = "Ana Pérez", con_foto: bool = False) -> dict:
    data = {"nombre": nombre, "cargo": "Diseño", "descripcion": "Encargada de diseño", "visible": "true"}
    files = None
    if con_foto:
        archivo = io.BytesIO(IMAGEN_JPEG_1X1)
        files = {"foto": ("foto.jpg", archivo, "image/jpeg")}
    response = client.post("/api/v1/nosotros/miembros", headers=headers, data=data, files=files)
    assert response.status_code == 201, response.text
    return response.json()


def test_publico_no_requiere_autenticacion() -> None:
    response = client.get("/api/v1/nosotros/publico")
    assert response.status_code == 200
    body = response.json()
    assert "pagina" in body
    assert "equipo" in body


def test_requiere_rol_para_ver_admin_y_editar() -> None:
    assert client.get("/api/v1/nosotros").status_code == 401
    assert client.put("/api/v1/nosotros", json={"intro": "x"}).status_code == 401


def test_actualizar_textos_de_la_pagina() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    respuesta = client.put(
        "/api/v1/nosotros",
        headers=headers,
        json={"mision": "Nueva misión de prueba."},
    )
    assert respuesta.status_code == 200
    assert respuesta.json()["mision"] == "Nueva misión de prueba."

    publico = client.get("/api/v1/nosotros/publico")
    assert publico.json()["pagina"]["mision"] == "Nueva misión de prueba."


def test_crear_listar_y_ocultar_miembro() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    creado = _crear_miembro(headers, nombre="Juan Soto", con_foto=True)
    assert creado["fotoUrl"].startswith("/uploads/nosotros/")

    admin = client.get("/api/v1/nosotros", headers=headers)
    assert admin.status_code == 200
    assert any(m["id"] == creado["id"] for m in admin.json()["equipo"])

    publico = client.get("/api/v1/nosotros/publico")
    assert any(m["id"] == creado["id"] for m in publico.json()["equipo"])

    oculto = client.patch(
        f"/api/v1/nosotros/miembros/{creado['id']}", headers=headers, json={"visible": False}
    )
    assert oculto.status_code == 200
    assert oculto.json()["visible"] is False

    publico_tras_ocultar = client.get("/api/v1/nosotros/publico")
    assert all(m["id"] != creado["id"] for m in publico_tras_ocultar.json()["equipo"])


def test_reordenar_y_eliminar_miembro() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    primero = _crear_miembro(headers, nombre="Miembro A")
    segundo = _crear_miembro(headers, nombre="Miembro B")

    reordenado = client.patch(
        "/api/v1/nosotros/miembros/orden",
        headers=headers,
        json={"items": [{"id": primero["id"], "orden": 99}, {"id": segundo["id"], "orden": 1}]},
    )
    assert reordenado.status_code == 200
    posiciones = {m["id"]: i for i, m in enumerate(reordenado.json())}
    assert posiciones[segundo["id"]] < posiciones[primero["id"]]

    eliminado = client.delete(f"/api/v1/nosotros/miembros/{primero['id']}", headers=headers)
    assert eliminado.status_code == 204

    publico = client.get("/api/v1/nosotros/publico")
    assert all(m["id"] != primero["id"] for m in publico.json()["equipo"])


def test_rechaza_formato_de_foto_no_soportado() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    archivo = io.BytesIO(b"no es una imagen real")
    response = client.post(
        "/api/v1/nosotros/miembros",
        headers=headers,
        data={"nombre": "Miembro inválido", "cargo": "", "descripcion": "", "visible": "true"},
        files={"foto": ("archivo.txt", archivo, "text/plain")},
    )
    assert response.status_code == 400
