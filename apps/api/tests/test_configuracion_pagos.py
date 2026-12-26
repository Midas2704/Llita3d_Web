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
    response = client.get("/api/v1/configuracion/pagos")
    assert response.status_code == 401


def test_obtener_y_actualizar_descuento_transferencia() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}

    inicial = client.get("/api/v1/configuracion/pagos", headers=headers)
    assert inicial.status_code == 200
    assert inicial.json()["descuentoTransferenciaPct"] == 0.035
    assert inicial.json()["adelantoPedidoPersonalizadoPct"] == 0.5
    assert inicial.json()["pagoAlRecibirHabilitado"] is True
    assert inicial.json()["cuotasHabilitado"] is True
    assert inicial.json()["cuotasMontoMinimo"] == 50000
    assert inicial.json()["cuotasMaximas"] == 3

    payload = {
        "descuentoTransferenciaPct": 0.05,
        "adelantoPedidoPersonalizadoPct": 0.3,
        "textoCondicionesPago": "Texto de prueba.",
        "pagoAlRecibirHabilitado": True,
        "cuotasHabilitado": True,
        "cuotasMontoMinimo": 80000,
        "cuotasMaximas": 2,
    }
    actualizado = client.put("/api/v1/configuracion/pagos", json=payload, headers=headers)
    assert actualizado.status_code == 200, actualizado.text
    assert actualizado.json()["descuentoTransferenciaPct"] == 0.05
    assert actualizado.json()["adelantoPedidoPersonalizadoPct"] == 0.3
    assert actualizado.json()["textoCondicionesPago"] == "Texto de prueba."
    assert actualizado.json()["cuotasMontoMinimo"] == 80000
    assert actualizado.json()["cuotasMaximas"] == 2

    de_nuevo = client.get("/api/v1/configuracion/pagos", headers=headers)
    assert de_nuevo.json()["descuentoTransferenciaPct"] == 0.05

    # Vuelve al valor por defecto para no afectar otros tests del módulo de pagos.
    client.put(
        "/api/v1/configuracion/pagos",
        json={
            "descuentoTransferenciaPct": 0.035,
            "adelantoPedidoPersonalizadoPct": 0.5,
            "textoCondicionesPago": inicial.json()["textoCondicionesPago"],
            "pagoAlRecibirHabilitado": True,
            "cuotasHabilitado": True,
            "cuotasMontoMinimo": 50000,
            "cuotasMaximas": 3,
        },
        headers=headers,
    )
