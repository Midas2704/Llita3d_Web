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


def test_obtener_es_publico() -> None:
    response = client.get("/api/v1/configuracion/terminos")
    assert response.status_code == 200
    data = response.json()
    assert data["condicionesGenerales"]
    assert data["plazosEntrega"]
    assert data["condicionesPago"]
    assert data["cancelaciones"]
    assert data["politicaDevoluciones"]


def test_actualizar_requiere_autenticacion() -> None:
    response = client.put("/api/v1/configuracion/terminos", json={"cancelaciones": "Texto nuevo."})
    assert response.status_code == 401


def test_actualizar_una_seccion() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    original = client.get("/api/v1/configuracion/terminos").json()

    payload = {"cancelaciones": "Nueva política de cancelación."}
    actualizado = client.put("/api/v1/configuracion/terminos", json=payload, headers=headers)
    assert actualizado.status_code == 200, actualizado.text
    assert actualizado.json()["cancelaciones"] == "Nueva política de cancelación."
    # Las demás secciones no se tocan al actualizar solo una.
    assert actualizado.json()["plazosEntrega"] == original["plazosEntrega"]

    # Vuelve al valor original para no afectar otros tests.
    restaurar = {"cancelaciones": original["cancelaciones"]}
    client.put("/api/v1/configuracion/terminos", json=restaurar, headers=headers)
