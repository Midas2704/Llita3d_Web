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


def test_crear_gasto_y_flujo_caja() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    creado = client.post(
        "/api/v1/finanzas/gastos",
        headers=headers,
        json={
            "categoria": "FILAMENTO",
            "descripcion": "Compra de PLA",
            "monto": 20000,
            "fecha": "2026-12-01",
        },
    )
    assert creado.status_code == 201, creado.text

    gastos = client.get("/api/v1/finanzas/gastos", headers=headers)
    assert gastos.status_code == 200
    assert any(g["descripcion"] == "Compra de PLA" for g in gastos.json())

    flujo = client.get("/api/v1/finanzas/flujo-caja", headers=headers)
    assert flujo.status_code == 200
    mes = next(f for f in flujo.json() if f["mes"] == "2026-12")
    assert mes["gastos"] >= 20000

    csv_response = client.get("/api/v1/finanzas/export.csv", headers=headers)
    assert csv_response.status_code == 200
    assert "Compra de PLA" in csv_response.text
