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


def _registrar_cliente(email: str) -> dict:
    response = client.post(
        "/api/v1/clientes/registro",
        json={
            "nombre": "Cliente de prueba",
            "email": email,
            "telefono": "+56911112222",
            "password": "Prueba123",
        },
    )
    assert response.status_code == 201, response.text
    datos = response.json()
    verificacion = client.get(
        "/api/v1/clientes/verificar-email", params={"token": datos["tokenVerificacion"]}
    )
    assert verificacion.status_code == 200, verificacion.text
    return datos


def _crear_pedido_cotizado(staff_headers: dict, cliente_email: str, total: float) -> str:
    creado = client.post(
        "/api/v1/pedidos",
        json={
            "clienteEmail": cliente_email,
            "productoSlug": "pack-corporativo",
            "productoNombre": "Pack corporativo merchandising",
            "cantidad": 1,
        },
        headers=staff_headers,
    )
    assert creado.status_code == 201, creado.text
    pedido_id = creado.json()["id"]

    cotizado = client.patch(
        f"/api/v1/pedidos/{pedido_id}/estado",
        json={"estado": "COTIZADO", "total": total, "nota": "Cotización lista."},
        headers=staff_headers,
    )
    assert cotizado.status_code == 200, cotizado.text
    return pedido_id


def test_pedido_bajo_el_minimo_no_es_elegible() -> None:
    staff_headers = {"Authorization": f"Bearer {_admin_token()}"}
    registro = _registrar_cliente("cuotas.chico@example.com")
    cliente_headers = {"Authorization": f"Bearer {registro['access_token']}"}

    pedido_id = _crear_pedido_cotizado(staff_headers, "cuotas.chico@example.com", 10000)

    elegibilidad = client.get(f"/api/v1/pedidos/{pedido_id}/cuotas/opciones", headers=cliente_headers)
    assert elegibilidad.status_code == 200
    assert elegibilidad.json()["elegible"] is False

    rechazado = client.post(
        f"/api/v1/pedidos/{pedido_id}/cuotas", json={"numeroCuotas": 2}, headers=cliente_headers
    )
    assert rechazado.status_code == 409


def test_crear_plan_y_pagar_cada_cuota() -> None:
    staff_headers = {"Authorization": f"Bearer {_admin_token()}"}
    registro = _registrar_cliente("cuotas.grande@example.com")
    cliente_headers = {"Authorization": f"Bearer {registro['access_token']}"}

    pedido_id = _crear_pedido_cotizado(staff_headers, "cuotas.grande@example.com", 90000)

    elegibilidad = client.get(f"/api/v1/pedidos/{pedido_id}/cuotas/opciones", headers=cliente_headers)
    assert elegibilidad.status_code == 200
    assert elegibilidad.json()["elegible"] is True
    assert elegibilidad.json()["cuotasMaximas"] == 3

    # Pide más cuotas que el máximo configurado (3), antes de crear el plan.
    excedido = client.post(
        f"/api/v1/pedidos/{pedido_id}/cuotas", json={"numeroCuotas": 4}, headers=cliente_headers
    )
    assert excedido.status_code == 422

    plan = client.post(
        f"/api/v1/pedidos/{pedido_id}/cuotas", json={"numeroCuotas": 3}, headers=cliente_headers
    )
    assert plan.status_code == 201, plan.text
    pedido = plan.json()
    assert len(pedido["cuotas"]) == 3
    assert round(sum(c["monto"] for c in pedido["cuotas"]), 2) == 90000
    assert all(c["pagada"] is False for c in pedido["cuotas"])

    # No se puede crear un segundo plan sobre el mismo pedido.
    segundo_plan = client.post(
        f"/api/v1/pedidos/{pedido_id}/cuotas", json={"numeroCuotas": 2}, headers=cliente_headers
    )
    assert segundo_plan.status_code == 409

    for numero_esperado in (1, 2, 3):
        opciones = client.get(f"/api/v1/pedidos/{pedido_id}/pago/opciones", headers=cliente_headers)
        assert opciones.status_code == 200, opciones.text
        assert opciones.json()["etapa"] == "CUOTA"
        assert opciones.json()["cuotaNumero"] == numero_esperado
        assert opciones.json()["cuotasTotal"] == 3

        pago = client.post(
            f"/api/v1/pedidos/{pedido_id}/pago", json={"metodo": "TRANSFERENCIA"}, headers=cliente_headers
        )
        assert pago.status_code == 200, pago.text
        assert pago.json()["pago"]["tipo"] == "CUOTA"
        assert pago.json()["pago"]["referencia"].endswith(f"-CUOTA{numero_esperado}")

        confirmado = client.post(
            f"/api/v1/pedidos/{pedido_id}/confirmar-pago",
            data={"nota": "Cuota verificada."},
            files={"comprobante": ("comprobante.jpg", b"contenido-de-prueba", "image/jpeg")},
            headers=staff_headers,
        )
        assert confirmado.status_code == 200, confirmado.text

        if numero_esperado < 3:
            assert confirmado.json()["estado"] == "PAGADO_PARCIALMENTE"
        else:
            assert confirmado.json()["estado"] == "PAGADO_COMPLETO"

    final = client.get(f"/api/v1/pedidos/{pedido_id}", headers=cliente_headers)
    assert final.status_code == 200
    assert all(c["pagada"] is True for c in final.json()["cuotas"])
    assert final.json()["saldoPendiente"] == 0

    sin_mas_pagos = client.get(f"/api/v1/pedidos/{pedido_id}/pago/opciones", headers=cliente_headers)
    assert sin_mas_pagos.status_code == 409


def test_no_se_puede_crear_plan_con_pago_ya_iniciado() -> None:
    staff_headers = {"Authorization": f"Bearer {_admin_token()}"}
    registro = _registrar_cliente("cuotas.conflicto@example.com")
    cliente_headers = {"Authorization": f"Bearer {registro['access_token']}"}

    pedido_id = _crear_pedido_cotizado(staff_headers, "cuotas.conflicto@example.com", 90000)

    pago = client.post(
        f"/api/v1/pedidos/{pedido_id}/pago", json={"metodo": "TRANSFERENCIA"}, headers=cliente_headers
    )
    assert pago.status_code == 200, pago.text

    plan = client.post(
        f"/api/v1/pedidos/{pedido_id}/cuotas", json={"numeroCuotas": 2}, headers=cliente_headers
    )
    assert plan.status_code == 409
