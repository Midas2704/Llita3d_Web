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


def _crear_cotizacion(nombre: str = "Ana", email: str = "ana@example.com") -> str:
    response = client.post(
        "/api/v1/submissions/cotizacion",
        json={
            "datos": {
                "nombre": nombre,
                "email": email,
                "telefono": "+56911111111",
                "producto": "llavero-nfc",
                "cantidad": 10,
            }
        },
    )
    assert response.status_code == 201, response.text
    return response.json()["referencia"]


def _subir_mockup(headers: dict, submission_id: str) -> dict:
    archivo = io.BytesIO(IMAGEN_JPEG_1X1)
    response = client.put(
        f"/api/v1/submissions/{submission_id}/mockup",
        headers=headers,
        files={"imagen": ("mockup.jpg", archivo, "image/jpeg")},
    )
    assert response.status_code == 200, response.text
    return response.json()


def test_subir_mockup_requiere_autenticacion() -> None:
    referencia = _crear_cotizacion("Beto", "beto@example.com")
    listado = client.get(
        "/api/v1/submissions", headers={"Authorization": f"Bearer {_admin_token()}"}
    ).json()
    submission_id = next(s["id"] for s in listado if s["referencia"] == referencia)

    archivo = io.BytesIO(IMAGEN_JPEG_1X1)
    response = client.put(
        f"/api/v1/submissions/{submission_id}/mockup",
        files={"imagen": ("mockup.jpg", archivo, "image/jpeg")},
    )
    assert response.status_code == 401


def test_flujo_completo_subir_aprobar_mockup() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    referencia = _crear_cotizacion("Carla", "carla@example.com")

    listado = client.get("/api/v1/submissions", headers=headers).json()
    submission = next(s for s in listado if s["referencia"] == referencia)

    subido = _subir_mockup(headers, submission["id"])
    assert subido["mockupUrl"].startswith("/uploads/mockups/")
    assert subido["mockupEstado"] == "ESPERANDO_APROBACION_MOCKUP"

    publico = client.get(f"/api/v1/submissions/mockup/{referencia}")
    assert publico.status_code == 200
    assert publico.json()["mockupEstado"] == "ESPERANDO_APROBACION_MOCKUP"

    aprobado = client.post(f"/api/v1/submissions/mockup/{referencia}/aprobar")
    assert aprobado.status_code == 200
    assert aprobado.json()["mockupEstado"] == "MOCKUP_APROBADO"


def test_rechazar_mockup_y_resubir_limpia_comentario() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    referencia = _crear_cotizacion("Diego", "diego@example.com")

    listado = client.get("/api/v1/submissions", headers=headers).json()
    submission = next(s for s in listado if s["referencia"] == referencia)
    _subir_mockup(headers, submission["id"])

    rechazado = client.post(
        f"/api/v1/submissions/mockup/{referencia}/rechazar", json={"comentario": "Cambiar el color"}
    )
    assert rechazado.status_code == 200
    assert rechazado.json()["mockupEstado"] == "MOCKUP_RECHAZADO"
    assert rechazado.json()["mockupComentario"] == "Cambiar el color"

    resubido = _subir_mockup(headers, submission["id"])
    assert resubido["mockupEstado"] == "ESPERANDO_APROBACION_MOCKUP"
    assert "mockupComentario" not in resubido


def test_mockup_publico_404_si_no_existe() -> None:
    _crear_cotizacion("Elena", "elena@example.com")
    response = client.get("/api/v1/submissions/mockup/SOL-NOEXISTE-00000")
    assert response.status_code == 404
