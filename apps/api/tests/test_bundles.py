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


def _registrar_cliente(email: str) -> str:
    registro = client.post(
        "/api/v1/clientes/registro",
        json={
            "nombre": "Cliente bundle",
            "email": email,
            "telefono": "+56911113333",
            "password": "Prueba123",
        },
    )
    assert registro.status_code == 201, registro.text
    token_verificacion = registro.json()["tokenVerificacion"]
    verificacion = client.get(
        "/api/v1/clientes/verificar-email", params={"token": token_verificacion}
    )
    assert verificacion.status_code == 200, verificacion.text
    login = client.post("/api/v1/clientes/login", json={"email": email, "password": "Prueba123"})
    return login.json()["access_token"]


def _crear_producto_tienda(headers: dict, nombre: str, precio: int) -> str:
    creado = client.post(
        "/api/v1/tienda",
        headers=headers,
        json={"nombre": nombre, "categoriaSlug": "llaveros", "precio": precio, "stock": 10},
    )
    assert creado.status_code == 201, creado.text
    return creado.json()["id"]


def test_crear_bundle_con_precio_especial_y_ahorro() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    id_a = _crear_producto_tienda(headers, "Llavero A", 2000)
    id_b = _crear_producto_tienda(headers, "Llavero B", 3000)

    creado = client.post(
        "/api/v1/bundles",
        headers=headers,
        json={
            "nombre": "Pack llaveros",
            "descripcion": "Dos llaveros juntos, más barato.",
            "precio": 4000,
            "stock": 5,
            "items": [
                {"productoTipo": "tienda", "productoId": id_a, "cantidad": 1},
                {"productoTipo": "tienda", "productoId": id_b, "cantidad": 1},
            ],
        },
    )
    assert creado.status_code == 201, creado.text
    data = creado.json()
    assert data["id"].startswith("bundle-")
    assert data["precio"] == 4000
    assert data["precioNormal"] == 5000
    assert data["ahorro"] == 1000
    assert len(data["items"]) == 2
    assert {i["productoNombre"] for i in data["items"]} == {"Llavero A", "Llavero B"}


def test_bundle_requiere_al_menos_dos_items() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    id_a = _crear_producto_tienda(headers, "Llavero solo", 2000)

    rechazado = client.post(
        "/api/v1/bundles",
        headers=headers,
        json={
            "nombre": "Pack inválido",
            "precio": 1000,
            "stock": 5,
            "items": [{"productoTipo": "tienda", "productoId": id_a, "cantidad": 1}],
        },
    )
    assert rechazado.status_code == 422


def test_listar_actualizar_y_eliminar_bundle() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    id_a = _crear_producto_tienda(headers, "Llavero C", 1000)
    id_b = _crear_producto_tienda(headers, "Llavero D", 1500)

    creado = client.post(
        "/api/v1/bundles",
        headers=headers,
        json={
            "nombre": "Pack editable",
            "precio": 2000,
            "stock": 3,
            "items": [
                {"productoTipo": "tienda", "productoId": id_a, "cantidad": 1},
                {"productoTipo": "tienda", "productoId": id_b, "cantidad": 1},
            ],
        },
    )
    bundle_id = creado.json()["id"]

    listado = client.get("/api/v1/bundles")
    assert any(b["id"] == bundle_id for b in listado.json())

    actualizado = client.patch(
        f"/api/v1/bundles/{bundle_id}", headers=headers, json={"precio": 1800, "visible": False}
    )
    assert actualizado.status_code == 200, actualizado.text
    assert actualizado.json()["precio"] == 1800
    assert actualizado.json()["visible"] is False

    eliminado = client.delete(f"/api/v1/bundles/{bundle_id}", headers=headers)
    assert eliminado.status_code == 204
    assert client.get(f"/api/v1/bundles/{bundle_id}").status_code == 404


def test_bundle_flujo_de_compra_con_descuento_de_stock() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    id_a = _crear_producto_tienda(headers, "Llavero E", 1000)
    id_b = _crear_producto_tienda(headers, "Llavero F", 1000)

    creado = client.post(
        "/api/v1/bundles",
        headers=headers,
        json={
            "nombre": "Pack con stock",
            "precio": 1500,
            "stock": 1,
            "items": [
                {"productoTipo": "tienda", "productoId": id_a, "cantidad": 1},
                {"productoTipo": "tienda", "productoId": id_b, "cantidad": 1},
            ],
        },
    )
    bundle_id = creado.json()["id"]

    cliente_token = _registrar_cliente("compradora.bundle@example.com")

    pedido = client.post(
        "/api/v1/pedidos/compra-directa",
        headers={"Authorization": f"Bearer {cliente_token}"},
        json={
            "productoSlug": bundle_id,
            "productoNombre": "Pack con stock",
            "cantidad": 1,
            "precioUnitario": 1500,
        },
    )
    assert pedido.status_code == 201, pedido.text

    descontado = client.patch(
        f"/api/v1/bundles/{bundle_id}/descontar-stock",
        params={"cantidad": 1},
        headers={"Authorization": f"Bearer {cliente_token}"},
    )
    assert descontado.status_code == 200, descontado.text
    assert descontado.json()["stock"] == 0
    assert descontado.json()["estado"] == "AGOTADO"

    sin_stock = client.patch(
        f"/api/v1/bundles/{bundle_id}/descontar-stock",
        params={"cantidad": 1},
        headers={"Authorization": f"Bearer {cliente_token}"},
    )
    assert sin_stock.status_code == 409
