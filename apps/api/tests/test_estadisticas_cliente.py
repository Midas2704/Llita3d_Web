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
            "nombre": "Cliente estadísticas",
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


def test_estadisticas_cliente_sin_pedidos() -> None:
    registro = _registrar_cliente("sinestadisticas@example.com")
    headers = {"Authorization": f"Bearer {registro['access_token']}"}
    response = client.get("/api/v1/pedidos/mias/estadisticas", headers=headers)
    assert response.status_code == 200
    datos = response.json()
    assert datos["totalGastado"] == 0
    assert datos["numeroPedidos"] == 0
    assert datos["pedidosCompletados"] == 0
    assert datos["categoriasFavoritas"] == []
    assert datos["direccionesUsadas"] == []


def test_estadisticas_cliente_con_pedido_pagado_y_envio() -> None:
    admin_token = _admin_token()
    staff_headers = {"Authorization": f"Bearer {admin_token}"}

    registro = _registrar_cliente("estadisticas@example.com")
    cliente_headers = {"Authorization": f"Bearer {registro['access_token']}"}

    creado = client.post(
        "/api/v1/pedidos",
        json={
            "clienteEmail": "estadisticas@example.com",
            "productoSlug": "llavero-nfc",
            "productoNombre": "Llavero NFC digital",
            "cantidad": 10,
        },
        headers=staff_headers,
    )
    assert creado.status_code == 201, creado.text
    pedido_id = creado.json()["id"]

    cotizado = client.patch(
        f"/api/v1/pedidos/{pedido_id}/estado",
        json={"estado": "COTIZADO", "total": 10000, "nota": "Cotización lista."},
        headers=staff_headers,
    )
    assert cotizado.status_code == 200, cotizado.text

    tarifa = client.post(
        "/api/v1/envios/tarifas", json={"region": "Metropolitana", "precio": 3000}, headers=staff_headers
    )
    assert tarifa.status_code == 201, tarifa.text

    envio = client.patch(
        f"/api/v1/pedidos/{pedido_id}/envio",
        json={"regionEnvio": "Metropolitana"},
        headers=cliente_headers,
    )
    assert envio.status_code == 200, envio.text

    pago = client.post(
        f"/api/v1/pedidos/{pedido_id}/pago", json={"metodo": "TRANSFERENCIA"}, headers=cliente_headers
    )
    assert pago.status_code == 200, pago.text

    confirmado = client.post(
        f"/api/v1/pedidos/{pedido_id}/confirmar-pago",
        data={"nota": "Transferencia verificada."},
        files={"comprobante": ("comprobante.jpg", b"contenido-de-prueba", "image/jpeg")},
        headers=staff_headers,
    )
    assert confirmado.status_code == 200, confirmado.text

    estadisticas = client.get("/api/v1/pedidos/mias/estadisticas", headers=cliente_headers)
    assert estadisticas.status_code == 200, estadisticas.text
    datos = estadisticas.json()
    assert datos["numeroPedidos"] == 1
    assert datos["totalGastado"] > 0
    assert any(c["categoriaSlug"] == "llaveros" for c in datos["categoriasFavoritas"])
    assert any(d["region"] == "Metropolitana" for d in datos["direccionesUsadas"])
