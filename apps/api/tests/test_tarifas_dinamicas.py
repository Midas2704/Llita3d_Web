import os
from datetime import date, timedelta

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


def test_vigentes_incluye_reglas_de_plazo_activas() -> None:
    response = client.get("/api/v1/tarifas-dinamicas/vigentes")
    assert response.status_code == 200
    nombres = [t["nombre"] for t in response.json()]
    assert "Último minuto (2 días o menos)" in nombres


def test_calcular_aplica_recargo_por_ultimo_minuto() -> None:
    manana = (date.today() + timedelta(days=1)).isoformat()
    response = client.post(
        "/api/v1/tarifas-dinamicas/calcular",
        json={"tipoPedido": "cotizador", "fechaEntregaDeseada": manana, "cantidadPiezas": 1},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["recargoPct"] == 25.0
    assert "Último minuto" in data["razon"]


def test_calcular_sin_fecha_no_aplica_recargo_de_plazo() -> None:
    response = client.post(
        "/api/v1/tarifas-dinamicas/calcular",
        json={"tipoPedido": "cotizador", "cantidadPiezas": 1},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["recargoPct"] == 0.0
    assert data["razon"] is None


def test_crud_admin_tarifa_dinamica() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}

    creada = client.post(
        "/api/v1/tarifas-dinamicas",
        json={
            "nombre": "Prueba festivo",
            "tipo": "FECHA_FESTIVA",
            "recargoPct": 12.5,
            "fechaInicio": "2030-01-01",
            "fechaFin": "2030-01-05",
        },
        headers=headers,
    )
    assert creada.status_code == 201, creada.text
    tarifa_id = creada.json()["id"]

    listado = client.get("/api/v1/tarifas-dinamicas", headers=headers)
    assert listado.status_code == 200
    assert any(t["id"] == tarifa_id for t in listado.json())

    actualizada = client.put(
        f"/api/v1/tarifas-dinamicas/{tarifa_id}", json={"recargoPct": 18.0}, headers=headers
    )
    assert actualizada.status_code == 200
    assert actualizada.json()["recargoPct"] == 18.0

    eliminada = client.delete(f"/api/v1/tarifas-dinamicas/{tarifa_id}", headers=headers)
    assert eliminada.status_code == 204


def test_crear_tarifa_dinamica_sin_campos_del_tipo_falla() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    response = client.post(
        "/api/v1/tarifas-dinamicas",
        json={"nombre": "Sin umbral", "tipo": "PLAZO_ENTREGA", "recargoPct": 10.0},
        headers=headers,
    )
    assert response.status_code == 422


def test_compra_directa_aplica_recargo_festivo_vigente() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    hoy = date.today()
    festivo = client.post(
        "/api/v1/tarifas-dinamicas",
        json={
            "nombre": "Festivo de prueba hoy",
            "tipo": "FECHA_FESTIVA",
            "recargoPct": 20.0,
            "fechaInicio": (hoy - timedelta(days=1)).isoformat(),
            "fechaFin": (hoy + timedelta(days=1)).isoformat(),
        },
        headers=headers,
    )
    assert festivo.status_code == 201, festivo.text

    registro = client.post(
        "/api/v1/clientes/registro",
        json={
            "nombre": "Cliente festivo",
            "email": "festivo@example.com",
            "telefono": "+56911114444",
            "password": "Prueba123",
        },
    )
    assert registro.status_code == 201, registro.text
    cliente_headers = {"Authorization": f"Bearer {registro.json()['access_token']}"}
    verificacion = client.get(
        "/api/v1/clientes/verificar-email", params={"token": registro.json()["tokenVerificacion"]}
    )
    assert verificacion.status_code == 200, verificacion.text

    compra = client.post(
        "/api/v1/pedidos/compra-directa",
        json={
            "productoSlug": "llavero-nfc-digital",
            "productoNombre": "Llavero NFC digital",
            "cantidad": 1,
            "precioUnitario": 10000,
        },
        headers=cliente_headers,
    )
    assert compra.status_code == 201, compra.text
    pedido = compra.json()
    assert pedido["total"] == 12000
    assert pedido["recargoDinamicoPct"] == 20.0
    assert "Festivo de prueba hoy" in (pedido["recargoDinamicoDetalle"] or "")

    client.delete(f"/api/v1/tarifas-dinamicas/{festivo.json()['id']}", headers=headers)
