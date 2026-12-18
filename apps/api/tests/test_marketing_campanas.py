import os

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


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


def test_crear_y_actualizar_campana() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    creada = client.post(
        "/api/v1/marketing/campanas",
        headers=headers,
        json={
            "nombre": "Promo verano",
            "canal": "REDES_SOCIALES",
            "fechaInicio": "2026-12-01T00:00:00.000Z",
            "fechaFin": "2026-12-31T00:00:00.000Z",
        },
    )
    assert creada.status_code == 201, creada.text
    campana = creada.json()
    assert campana["estado"] == "BORRADOR"

    actualizada = client.patch(
        f"/api/v1/marketing/campanas/{campana['id']}",
        headers=headers,
        json={"estado": "ACTIVA", "clientesAlcanzados": 120, "conversiones": 4},
    )
    assert actualizada.status_code == 200, actualizada.text
    assert actualizada.json()["estado"] == "ACTIVA"
    assert actualizada.json()["clientesAlcanzados"] == 120

    listado = client.get("/api/v1/marketing/campanas", headers=headers)
    assert listado.status_code == 200
    assert any(c["id"] == campana["id"] for c in listado.json())
