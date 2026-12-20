import os

import pytest
from fastapi.testclient import TestClient

from app.core.config import settings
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


def _crear_pedido_cotizado(email: str) -> tuple[str, dict]:
    admin_headers = {"Authorization": f"Bearer {_admin_token()}"}
    registro = client.post(
        "/api/v1/clientes/registro",
        json={"nombre": "Cliente MP", "email": email, "telefono": "+56911112222", "password": "Prueba123"},
    )
    assert registro.status_code == 201, registro.text
    cliente_headers = {"Authorization": f"Bearer {registro.json()['access_token']}"}
    verificacion = client.get(
        "/api/v1/clientes/verificar-email", params={"token": registro.json()["tokenVerificacion"]}
    )
    assert verificacion.status_code == 200, verificacion.text

    creado = client.post(
        "/api/v1/pedidos",
        json={
            "clienteEmail": email,
            "productoSlug": "llavero-nfc-digital",
            "productoNombre": "Llavero NFC digital",
            "cantidad": 5,
        },
        headers=admin_headers,
    )
    assert creado.status_code == 201, creado.text
    pedido_id = creado.json()["id"]

    cotizado = client.patch(
        f"/api/v1/pedidos/{pedido_id}/estado",
        json={"estado": "COTIZADO", "total": 10000, "nota": "Cotización lista."},
        headers=admin_headers,
    )
    assert cotizado.status_code == 200
    return pedido_id, cliente_headers


def test_opciones_pago_aplica_descuento_por_transferencia() -> None:
    pedido_id, cliente_headers = _crear_pedido_cotizado("opciones.pago@example.com")

    respuesta = client.get(f"/api/v1/pedidos/{pedido_id}/pago/opciones", headers=cliente_headers)
    assert respuesta.status_code == 200, respuesta.text
    data = respuesta.json()
    assert data["totalBase"] == 10000.0

    por_metodo = {o["metodo"]: o for o in data["opciones"]}
    assert por_metodo["TRANSFERENCIA"]["habilitado"] is True
    assert por_metodo["TRANSFERENCIA"]["monto"] < data["totalBase"]
    assert por_metodo["MERCADOPAGO"]["monto"] == data["totalBase"]
    # Sin MP_ACCESS_TOKEN configurado en el entorno de pruebas, debe mostrarse
    # como no disponible ("Próximamente" en el checkout).
    assert por_metodo["MERCADOPAGO"]["habilitado"] is False
    assert por_metodo["FLOW"]["habilitado"] is False


def test_iniciar_pago_transferencia_cobra_el_monto_con_descuento() -> None:
    pedido_id, cliente_headers = _crear_pedido_cotizado("transferencia.descuento@example.com")

    pago = client.post(
        f"/api/v1/pedidos/{pedido_id}/pago",
        json={"metodo": "TRANSFERENCIA"},
        headers=cliente_headers,
    )
    assert pago.status_code == 200, pago.text
    assert pago.json()["pago"]["monto"] < 10000.0


def test_mercadopago_sin_token_configurado_devuelve_422() -> None:
    pedido_id, cliente_headers = _crear_pedido_cotizado("mp.sin.token@example.com")

    respuesta = client.post(f"/api/v1/pedidos/{pedido_id}/pago/mercadopago", headers=cliente_headers)
    assert respuesta.status_code == 422


def test_mercadopago_con_token_crea_preferencia_y_redirige(monkeypatch: pytest.MonkeyPatch) -> None:
    pedido_id, cliente_headers = _crear_pedido_cotizado("mp.con.token@example.com")

    monkeypatch.setattr(settings, "mp_access_token", "TEST-token")
    monkeypatch.setattr(
        "app.api.v1.pedidos.crear_preferencia",
        lambda **kwargs: {"id": "pref-123", "init_point": "https://mercadopago.cl/checkout/pref-123"},
    )

    respuesta = client.post(f"/api/v1/pedidos/{pedido_id}/pago/mercadopago", headers=cliente_headers)
    assert respuesta.status_code == 200, respuesta.text
    assert respuesta.json()["initPoint"] == "https://mercadopago.cl/checkout/pref-123"

    pedido = client.get(f"/api/v1/pedidos/{pedido_id}", headers=cliente_headers)
    assert pedido.json()["estado"] == "PENDIENTE_PAGO"
    assert pedido.json()["pago"]["metodo"] == "MERCADOPAGO"
    assert pedido.json()["pago"]["monto"] == 10000.0


def test_webhook_mercadopago_confirma_pago_aprobado(monkeypatch: pytest.MonkeyPatch) -> None:
    pedido_id, cliente_headers = _crear_pedido_cotizado("mp.webhook@example.com")

    monkeypatch.setattr(settings, "mp_access_token", "TEST-token")
    monkeypatch.setattr(
        "app.api.v1.pedidos.crear_preferencia",
        lambda **kwargs: {"id": "pref-456", "init_point": "https://mercadopago.cl/checkout/pref-456"},
    )
    respuesta = client.post(f"/api/v1/pedidos/{pedido_id}/pago/mercadopago", headers=cliente_headers)
    assert respuesta.status_code == 200, respuesta.text

    referencia_pago = client.get(f"/api/v1/pedidos/{pedido_id}", headers=cliente_headers).json()["pago"][
        "referencia"
    ]

    monkeypatch.setattr(
        "app.api.v1.webhooks.obtener_pago",
        lambda payment_id: {"status": "approved", "external_reference": referencia_pago},
    )

    webhook = client.post(
        "/api/v1/webhooks/mercadopago",
        params={"type": "payment", "data.id": "999"},
        json={},
    )
    assert webhook.status_code == 200, webhook.text

    pedido = client.get(f"/api/v1/pedidos/{pedido_id}", headers=cliente_headers)
    assert pedido.json()["estado"] == "PAGADO"
    assert pedido.json()["pago"]["confirmadoEn"] is not None


def test_webhook_mercadopago_ignora_eventos_que_no_son_pago() -> None:
    webhook = client.post(
        "/api/v1/webhooks/mercadopago",
        params={"type": "merchant_order", "data.id": "1"},
        json={},
    )
    assert webhook.status_code == 200
    assert webhook.json() == {"recibido": True}
