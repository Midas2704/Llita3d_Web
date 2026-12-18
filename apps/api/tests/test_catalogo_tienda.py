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
    client.post(
        "/api/v1/clientes/registro",
        json={
            "nombre": "Cliente tienda",
            "email": email,
            "telefono": "+56911112222",
            "password": "Prueba123",
        },
    )
    login = client.post("/api/v1/clientes/login", json={"email": email, "password": "Prueba123"})
    return login.json()["access_token"]


def test_catalogo_publico_tiene_semilla() -> None:
    response = client.get("/api/v1/catalogo")
    assert response.status_code == 200
    productos = response.json()
    assert len(productos) == 9
    assert any(p["slug"] == "medalla-circular-deportiva" for p in productos)


def test_crear_actualizar_y_eliminar_producto_catalogo() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    creado = client.post(
        "/api/v1/catalogo",
        headers=headers,
        json={"nombre": "Producto de prueba", "categoriaSlug": "pruebas", "precioDesde": 1000},
    )
    assert creado.status_code == 201, creado.text
    slug = creado.json()["slug"]
    assert slug == "producto-de-prueba"

    actualizado = client.patch(
        f"/api/v1/catalogo/{slug}", headers=headers, json={"precioDesde": 2000}
    )
    assert actualizado.status_code == 200
    assert actualizado.json()["precioDesde"] == 2000

    eliminado = client.delete(f"/api/v1/catalogo/{slug}", headers=headers)
    assert eliminado.status_code == 204
    assert client.get(f"/api/v1/catalogo/{slug}").status_code == 404


def test_tienda_flujo_completo_con_descuento_de_stock() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    creado = client.post(
        "/api/v1/tienda",
        headers=headers,
        json={"nombre": "Llavero stock", "categoriaSlug": "llaveros", "precio": 1500, "stock": 2},
    )
    assert creado.status_code == 201, creado.text
    producto_id = creado.json()["id"]
    assert producto_id.startswith("tienda-")

    publico = client.get("/api/v1/tienda")
    assert any(p["id"] == producto_id for p in publico.json())

    cliente_token = _registrar_cliente("compradora.tienda@example.com")
    descontado = client.patch(
        f"/api/v1/tienda/{producto_id}/descontar-stock",
        params={"cantidad": 2},
        headers={"Authorization": f"Bearer {cliente_token}"},
    )
    assert descontado.status_code == 200, descontado.text
    assert descontado.json()["stock"] == 0
    assert descontado.json()["estado"] == "AGOTADO"

    sin_stock = client.patch(
        f"/api/v1/tienda/{producto_id}/descontar-stock",
        params={"cantidad": 1},
        headers={"Authorization": f"Bearer {cliente_token}"},
    )
    assert sin_stock.status_code == 409
