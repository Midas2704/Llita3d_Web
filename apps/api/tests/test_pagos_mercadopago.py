import os

import pytest
from fastapi.testclient import TestClient

from app.core.config import settings
from app.main import app

client = TestClient(app)


def _comprobante_falso() -> dict:
    return {"comprobante": ("comprobante.jpg", b"contenido-de-prueba", "image/jpeg")}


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
    # Pedido personalizado (origen por defecto): la primera etapa es el
    # adelanto (50% por defecto), no el total completo.
    pedido_id, cliente_headers = _crear_pedido_cotizado("opciones.pago@example.com")

    respuesta = client.get(f"/api/v1/pedidos/{pedido_id}/pago/opciones", headers=cliente_headers)
    assert respuesta.status_code == 200, respuesta.text
    data = respuesta.json()
    assert data["etapa"] == "ADELANTO"
    assert data["totalPedido"] == 10000.0
    assert data["totalBase"] == 5000.0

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
    assert pago.json()["pago"]["tipo"] == "ADELANTO"
    assert pago.json()["pago"]["monto"] < 5000.0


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
    assert pedido.json()["pago"]["tipo"] == "ADELANTO"
    assert pedido.json()["pago"]["monto"] == 5000.0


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
    # Solo se confirmó el adelanto: el pedido queda parcialmente pagado, no
    # "PAGADO" (eso solo ocurre con un pago único de 100%, p.ej. tienda).
    assert pedido.json()["estado"] == "PAGADO_PARCIALMENTE"
    assert pedido.json()["pago"]["confirmadoEn"] is not None


def test_flujo_completo_adelanto_y_saldo_pedido_personalizado() -> None:
    admin_headers = {"Authorization": f"Bearer {_admin_token()}"}
    pedido_id, cliente_headers = _crear_pedido_cotizado("adelanto.saldo@example.com")

    pago_adelanto = client.post(
        f"/api/v1/pedidos/{pedido_id}/pago", json={"metodo": "TRANSFERENCIA"}, headers=cliente_headers
    )
    assert pago_adelanto.status_code == 200, pago_adelanto.text

    confirmar_adelanto = client.post(
        f"/api/v1/pedidos/{pedido_id}/confirmar-pago", files=_comprobante_falso(), headers=admin_headers
    )
    assert confirmar_adelanto.status_code == 200, confirmar_adelanto.text
    assert confirmar_adelanto.json()["estado"] == "PAGADO_PARCIALMENTE"

    # El saldo ya se puede cotizar, pero no se puede pagar todavía: solo se
    # paga una vez el pedido llega a ENTREGADO.
    no_se_puede_pagar_aun = client.post(
        f"/api/v1/pedidos/{pedido_id}/pago", json={"metodo": "TRANSFERENCIA"}, headers=cliente_headers
    )
    assert no_se_puede_pagar_aun.status_code == 409

    for estado in ("EN_PRODUCCION", "LISTO"):
        avance = client.patch(
            f"/api/v1/pedidos/{pedido_id}/estado", json={"estado": estado}, headers=admin_headers
        )
        assert avance.status_code == 200, avance.text

    recibido = client.post(f"/api/v1/pedidos/{pedido_id}/recibir", headers=cliente_headers)
    assert recibido.status_code == 200
    assert recibido.json()["estado"] == "ENTREGADO"

    opciones_saldo = client.get(f"/api/v1/pedidos/{pedido_id}/pago/opciones", headers=cliente_headers)
    assert opciones_saldo.status_code == 200, opciones_saldo.text
    assert opciones_saldo.json()["etapa"] == "SALDO"
    assert opciones_saldo.json()["totalBase"] == 5000.0

    pago_saldo = client.post(
        f"/api/v1/pedidos/{pedido_id}/pago", json={"metodo": "TRANSFERENCIA"}, headers=cliente_headers
    )
    assert pago_saldo.status_code == 200, pago_saldo.text
    assert pago_saldo.json()["pago"]["tipo"] == "SALDO"

    confirmar_saldo = client.post(
        f"/api/v1/pedidos/{pedido_id}/confirmar-pago", files=_comprobante_falso(), headers=admin_headers
    )
    assert confirmar_saldo.status_code == 200, confirmar_saldo.text
    assert confirmar_saldo.json()["estado"] == "PAGADO_COMPLETO"
    assert len(confirmar_saldo.json()["pagos"]) == 2


def test_pago_manual_con_comprobante_y_avance_libre_de_etapa() -> None:
    admin_headers = {"Authorization": f"Bearer {_admin_token()}"}
    pedido_id, cliente_headers = _crear_pedido_cotizado("pago.manual@example.com")

    # Sin comprobante, se rechaza.
    sin_comprobante = client.post(
        f"/api/v1/pedidos/{pedido_id}/pagos/manual",
        data={"monto": "3000"},
        headers=admin_headers,
    )
    assert sin_comprobante.status_code == 422

    # Jefa registra un pago parcial (recibido por WhatsApp) con comprobante.
    manual = client.post(
        f"/api/v1/pedidos/{pedido_id}/pagos/manual",
        data={"monto": "3000", "nota": "Pagado por WhatsApp."},
        files=_comprobante_falso(),
        headers=admin_headers,
    )
    assert manual.status_code == 201, manual.text
    data = manual.json()
    assert data["estado"] == "PAGADO_PARCIALMENTE"
    assert data["totalPagado"] == 3000.0
    assert data["saldoPendiente"] == 7000.0
    assert data["pagos"][-1]["tipo"] == "MANUAL"
    assert data["pagos"][-1]["comprobanteUrl"] is not None

    # Jefa puede avanzar de etapa aunque el pedido no esté pagado por completo.
    avance = client.patch(
        f"/api/v1/pedidos/{pedido_id}/estado", json={"estado": "EN_PRODUCCION"}, headers=admin_headers
    )
    assert avance.status_code == 200, avance.text
    assert avance.json()["estado"] == "EN_PRODUCCION"

    # El monto no puede exceder el saldo pendiente.
    excede = client.post(
        f"/api/v1/pedidos/{pedido_id}/pagos/manual",
        data={"monto": "99999"},
        files=_comprobante_falso(),
        headers=admin_headers,
    )
    assert excede.status_code == 422

    # Un segundo pago manual que cubre el resto deja el pedido pagado por completo.
    resto = client.post(
        f"/api/v1/pedidos/{pedido_id}/pagos/manual",
        data={"monto": "7000"},
        files=_comprobante_falso(),
        headers=admin_headers,
    )
    assert resto.status_code == 201, resto.text
    assert resto.json()["estado"] == "PAGADO_COMPLETO"
    assert resto.json()["saldoPendiente"] == 0.0
    assert len(resto.json()["pagos"]) == 2


def test_webhook_mercadopago_ignora_eventos_que_no_son_pago() -> None:
    webhook = client.post(
        "/api/v1/webhooks/mercadopago",
        params={"type": "merchant_order", "data.id": "1"},
        json={},
    )
    assert webhook.status_code == 200
    assert webhook.json() == {"recibido": True}
