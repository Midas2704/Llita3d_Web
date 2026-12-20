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


def _crear_pedido_cotizado(headers: dict, email: str, producto_slug: str) -> tuple[str, dict]:
    registro = client.post(
        "/api/v1/clientes/registro",
        json={"nombre": "Cliente envío", "email": email, "telefono": "+56911112222", "password": "Prueba123"},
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
            "productoSlug": producto_slug,
            "productoNombre": "Producto de prueba",
            "cantidad": 1,
        },
        headers=headers,
    )
    assert creado.status_code == 201, creado.text
    pedido_id = creado.json()["id"]

    cotizado = client.patch(
        f"/api/v1/pedidos/{pedido_id}/estado",
        json={"estado": "COTIZADO", "total": 10000, "nota": "Cotización lista."},
        headers=headers,
    )
    assert cotizado.status_code == 200
    return pedido_id, cliente_headers


def test_crud_tarifas_envio() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}

    creada = client.post(
        "/api/v1/envios/tarifas", json={"region": "Metropolitana", "precio": 3500}, headers=headers
    )
    assert creada.status_code == 201, creada.text
    tarifa_id = creada.json()["id"]
    assert creada.json()["activa"] is True

    listado = client.get("/api/v1/envios/tarifas", headers=headers)
    assert listado.status_code == 200
    assert any(t["id"] == tarifa_id for t in listado.json())

    actualizada = client.put(
        f"/api/v1/envios/tarifas/{tarifa_id}", json={"precio": 4000}, headers=headers
    )
    assert actualizada.status_code == 200
    assert actualizada.json()["precio"] == 4000.0

    desactivada = client.put(
        f"/api/v1/envios/tarifas/{tarifa_id}", json={"activa": False}, headers=headers
    )
    assert desactivada.status_code == 200
    assert desactivada.json()["activa"] is False

    activas = client.get("/api/v1/envios/tarifas-activas")
    assert activas.status_code == 200
    assert not any(t["id"] == tarifa_id for t in activas.json())

    eliminada = client.delete(f"/api/v1/envios/tarifas/{tarifa_id}", headers=headers)
    assert eliminada.status_code == 204


def test_sin_rol_no_puede_gestionar_tarifas() -> None:
    response = client.get("/api/v1/envios/tarifas")
    assert response.status_code == 401


def test_checkout_suma_costo_de_envio_al_total() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    creada = client.post(
        "/api/v1/envios/tarifas", json={"region": "Norte", "precio": 5000}, headers=headers
    )
    assert creada.status_code == 201, creada.text

    pedido_id, cliente_headers = _crear_pedido_cotizado(
        headers, "envio.checkout@example.com", "medalla-circular-deportiva"
    )

    con_envio = client.patch(
        f"/api/v1/pedidos/{pedido_id}/envio", json={"regionEnvio": "Norte"}, headers=cliente_headers
    )
    assert con_envio.status_code == 200, con_envio.text
    assert con_envio.json()["costoEnvio"] == 5000.0

    opciones = client.get(f"/api/v1/pedidos/{pedido_id}/pago/opciones", headers=cliente_headers)
    assert opciones.status_code == 200
    # Pedido personalizado: la primera etapa es el adelanto (50% por
    # defecto) sobre el total CON envío incluido, no el total completo.
    assert opciones.json()["totalPedido"] == 15000.0
    assert opciones.json()["totalBase"] == 7500.0

    retiro = client.patch(
        f"/api/v1/pedidos/{pedido_id}/envio", json={"regionEnvio": None}, headers=cliente_headers
    )
    assert retiro.status_code == 200
    assert retiro.json()["costoEnvio"] == 0.0
    assert retiro.json()["regionEnvio"] is None

    opciones_sin_envio = client.get(f"/api/v1/pedidos/{pedido_id}/pago/opciones", headers=cliente_headers)
    assert opciones_sin_envio.json()["totalBase"] == 5000.0
