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


def _registrar_cliente(email: str) -> str:
    response = client.post(
        "/api/v1/clientes/registro",
        json={
            "nombre": "Cliente UGC",
            "email": email,
            "telefono": "+56911112222",
            "password": "Prueba123",
        },
    )
    assert response.status_code == 201, response.text
    datos = response.json()
    client.get("/api/v1/clientes/verificar-email", params={"token": datos["tokenVerificacion"]})
    login = client.post("/api/v1/clientes/login", json={"email": email, "password": "Prueba123"})
    assert login.status_code == 200
    return login.json()["access_token"]


def _subir_foto(headers: dict, descripcion: str = "Mi llavero en la mochila") -> dict:
    archivo = io.BytesIO(IMAGEN_JPEG_1X1)
    response = client.post(
        "/api/v1/clientes/mis-fotos",
        headers=headers,
        data={"descripcion": descripcion},
        files={"foto": ("foto.jpg", archivo, "image/jpeg")},
    )
    assert response.status_code == 201, response.text
    return response.json()


def test_cliente_sube_lista_y_borra_su_foto() -> None:
    token = _registrar_cliente("ugc.cliente1@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    foto = _subir_foto(headers)
    assert foto["visible"] is False
    assert foto["fotoUrl"].startswith("/uploads/ugc/")

    listado = client.get("/api/v1/clientes/mis-fotos", headers=headers)
    assert listado.status_code == 200
    assert any(f["id"] == foto["id"] for f in listado.json())

    borrado = client.delete(f"/api/v1/clientes/mis-fotos/{foto['id']}", headers=headers)
    assert borrado.status_code == 204

    listado2 = client.get("/api/v1/clientes/mis-fotos", headers=headers)
    assert all(f["id"] != foto["id"] for f in listado2.json())


def test_foto_no_aparece_publica_hasta_aprobarse() -> None:
    token = _registrar_cliente("ugc.cliente2@example.com")
    headers = {"Authorization": f"Bearer {token}"}
    foto = _subir_foto(headers, descripcion="En mi escritorio")

    publicas_antes = client.get("/api/v1/ugc/fotos")
    assert publicas_antes.status_code == 200
    assert all(f["id"] != foto["id"] for f in publicas_antes.json())

    admin_headers = {"Authorization": f"Bearer {_admin_token()}"}
    listado_admin = client.get("/api/v1/admin/ugc", headers=admin_headers)
    assert listado_admin.status_code == 200
    assert any(f["id"] == foto["id"] for f in listado_admin.json())

    aprobar = client.patch(
        f"/api/v1/admin/ugc/{foto['id']}", headers=admin_headers, json={"visible": True}
    )
    assert aprobar.status_code == 200
    assert aprobar.json()["visible"] is True

    publicas_despues = client.get("/api/v1/ugc/fotos")
    assert any(f["id"] == foto["id"] for f in publicas_despues.json())


def test_cliente_no_puede_borrar_foto_de_otro() -> None:
    token1 = _registrar_cliente("ugc.cliente3@example.com")
    token2 = _registrar_cliente("ugc.cliente4@example.com")
    foto = _subir_foto({"Authorization": f"Bearer {token1}"})

    respuesta = client.delete(
        f"/api/v1/clientes/mis-fotos/{foto['id']}", headers={"Authorization": f"Bearer {token2}"}
    )
    assert respuesta.status_code == 404


def test_requiere_autenticacion_para_subir_foto() -> None:
    archivo = io.BytesIO(IMAGEN_JPEG_1X1)
    response = client.post(
        "/api/v1/clientes/mis-fotos",
        data={"descripcion": "sin login"},
        files={"foto": ("foto.jpg", archivo, "image/jpeg")},
    )
    assert response.status_code == 401
