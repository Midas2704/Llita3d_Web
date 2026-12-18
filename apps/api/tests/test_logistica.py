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


def _crear_pedido_con_cliente(headers: dict, email: str) -> tuple[str, str]:
    registro = client.post(
        "/api/v1/clientes/registro",
        json={"nombre": "Cliente envío", "email": email, "telefono": "+56911112222", "password": "Prueba123"},
    )
    assert registro.status_code == 201, registro.text
    cliente_token = client.post(
        "/api/v1/clientes/login", json={"email": email, "password": "Prueba123"}
    ).json()["access_token"]

    pedido = client.post(
        "/api/v1/pedidos",
        headers=headers,
        json={
            "clienteEmail": email,
            "productoSlug": "medalla-circular-deportiva",
            "productoNombre": "Medalla circular deportiva",
            "cantidad": 5,
        },
    )
    assert pedido.status_code == 201, pedido.text
    return pedido.json()["id"], cliente_token


def test_crear_y_actualizar_envio_de_pedido() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    pedido_id, cliente_token = _crear_pedido_con_cliente(headers, "envio.cliente@example.com")

    sin_envio = client.get(f"/api/v1/logistica/envios/pedido/{pedido_id}", headers=headers)
    assert sin_envio.status_code == 200
    assert sin_envio.json() is None

    creado = client.patch(
        f"/api/v1/logistica/envios/pedido/{pedido_id}",
        headers=headers,
        json={"transportista": "Chilexpress", "tracking": "CL123", "estado": "PREPARANDO"},
    )
    assert creado.status_code == 200, creado.text
    assert creado.json()["estado"] == "PREPARANDO"
    assert len(creado.json()["historial"]) == 1

    actualizado = client.patch(
        f"/api/v1/logistica/envios/pedido/{pedido_id}",
        headers=headers,
        json={"estado": "EN_CAMINO", "nota": "Despachado."},
    )
    assert actualizado.status_code == 200
    assert actualizado.json()["estado"] == "EN_CAMINO"
    assert len(actualizado.json()["historial"]) == 2

    como_cliente = client.get(
        f"/api/v1/logistica/envios/pedido/{pedido_id}",
        headers={"Authorization": f"Bearer {cliente_token}"},
    )
    assert como_cliente.status_code == 200
    assert como_cliente.json()["estado"] == "EN_CAMINO"


def test_cliente_no_puede_ver_envio_de_otro() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    pedido_id, _ = _crear_pedido_con_cliente(headers, "dueno.envio@example.com")
    _, otro_token = _crear_pedido_con_cliente(headers, "otro.envio@example.com")

    respuesta = client.get(
        f"/api/v1/logistica/envios/pedido/{pedido_id}", headers={"Authorization": f"Bearer {otro_token}"}
    )
    assert respuesta.status_code == 404
