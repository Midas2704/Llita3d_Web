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
    return response.json()


def _crear_pedido(headers: dict, cliente_email: str) -> dict:
    respuesta = client.post(
        "/api/v1/pedidos",
        headers=headers,
        json={
            "clienteEmail": cliente_email,
            "productoSlug": "medalla-simple",
            "productoNombre": "Medalla simple",
            "cantidad": 2,
        },
    )
    assert respuesta.status_code == 201, respuesta.text
    return respuesta.json()


def test_pedido_nace_con_prioridad_normal() -> None:
    admin_token = _admin_token()
    headers = {"Authorization": f"Bearer {admin_token}"}
    cliente_email = "prioridad1@example.com"
    _registrar_cliente(cliente_email)

    pedido = _crear_pedido(headers, cliente_email)
    assert pedido["prioridad"] == 0


def test_actualizar_prioridad_pedido() -> None:
    admin_token = _admin_token()
    headers = {"Authorization": f"Bearer {admin_token}"}
    cliente_email = "prioridad2@example.com"
    _registrar_cliente(cliente_email)
    pedido = _crear_pedido(headers, cliente_email)

    respuesta = client.patch(
        f"/api/v1/pedidos/{pedido['id']}/prioridad", headers=headers, json={"prioridad": 2}
    )
    assert respuesta.status_code == 200, respuesta.text
    assert respuesta.json()["prioridad"] == 2

    invalida = client.patch(
        f"/api/v1/pedidos/{pedido['id']}/prioridad", headers=headers, json={"prioridad": 5}
    )
    assert invalida.status_code == 422


def test_listar_pedidos_ordenados_por_prioridad() -> None:
    admin_token = _admin_token()
    headers = {"Authorization": f"Bearer {admin_token}"}

    email_normal = "prioridad.normal@example.com"
    email_critico = "prioridad.critico@example.com"
    _registrar_cliente(email_normal)
    _registrar_cliente(email_critico)

    pedido_normal = _crear_pedido(headers, email_normal)
    pedido_critico = _crear_pedido(headers, email_critico)

    client.patch(f"/api/v1/pedidos/{pedido_critico['id']}/prioridad", headers=headers, json={"prioridad": 2})

    listado = client.get("/api/v1/pedidos", headers=headers, params={"orden_por": "prioridad_desc"})
    assert listado.status_code == 200
    ids = [p["id"] for p in listado.json()]
    assert ids.index(pedido_critico["id"]) < ids.index(pedido_normal["id"])
