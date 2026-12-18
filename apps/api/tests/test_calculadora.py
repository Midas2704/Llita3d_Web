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


def test_requiere_autenticacion() -> None:
    response = client.get("/api/v1/calculadora/config")
    assert response.status_code == 401


def test_obtener_y_actualizar_configuracion() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    inicial = client.get("/api/v1/calculadora/config", headers=headers)
    assert inicial.status_code == 200
    datos = inicial.json()
    assert len(datos["materiales"]) == 5
    assert datos["parametros"]["costoHoraMaquinaClp"] >= 0

    nuevo_payload = {
        "materiales": [{"material": "PLA", "precioGramoClp": 12.5}],
        "parametros": {
            "costoHoraMaquinaClp": 350,
            "costoKwhClp": 160,
            "potenciaMaquinaKw": 0.18,
            "overheadPct": 45,
        },
    }
    actualizado = client.put("/api/v1/calculadora/config", json=nuevo_payload, headers=headers)
    assert actualizado.status_code == 200, actualizado.text
    body = actualizado.json()
    pla = next(m for m in body["materiales"] if m["material"] == "PLA")
    assert pla["precioGramoClp"] == 12.5
    assert body["parametros"]["overheadPct"] == 45
