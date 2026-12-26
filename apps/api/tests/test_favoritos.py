import os

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def _admin_headers() -> dict:
    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "admin@llita3d.cl",
            "password": os.environ.get("SEED_ADMIN_PASSWORD", "change_me_on_first_login"),
        },
    )
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def _registrar_cliente(email: str) -> dict:
    response = client.post(
        "/api/v1/clientes/registro",
        json={
            "nombre": "Cliente favoritos",
            "email": email,
            "telefono": "+56933334444",
            "password": "Prueba123",
        },
    )
    assert response.status_code == 201, response.text
    datos = response.json()
    verificacion = client.get(
        "/api/v1/clientes/verificar-email", params={"token": datos["tokenVerificacion"]}
    )
    assert verificacion.status_code == 200, verificacion.text
    return {"Authorization": f"Bearer {datos['access_token']}"}


def test_favoritos_producto_catalogo_y_tienda() -> None:
    admin_headers = _admin_headers()
    cliente_headers = _registrar_cliente("favoritos-catalogo@example.com")

    producto = client.post(
        "/api/v1/catalogo",
        json={
            "nombre": "Medalla de prueba favoritos",
            "categoriaSlug": "medallas",
            "precioDesde": 3000,
            "imagenes": ["https://example.com/medalla.jpg"],
        },
        headers=admin_headers,
    )
    assert producto.status_code == 201, producto.text
    slug = producto.json()["slug"]

    tienda = client.post(
        "/api/v1/tienda",
        json={
            "nombre": "Llavero de prueba favoritos",
            "categoriaSlug": "llaveros",
            "precio": 4000,
            "stock": 5,
        },
        headers=admin_headers,
    )
    assert tienda.status_code == 201, tienda.text
    tienda_id = tienda.json()["id"]

    # Agregar ambos a favoritos.
    fav_producto = client.post(
        "/api/v1/favoritos",
        json={"itemTipo": "producto", "itemId": slug},
        headers=cliente_headers,
    )
    assert fav_producto.status_code == 201, fav_producto.text
    assert fav_producto.json()["nombre"] == "Medalla de prueba favoritos"
    assert fav_producto.json()["disponible"] is True

    fav_tienda = client.post(
        "/api/v1/favoritos",
        json={"itemTipo": "tienda", "itemId": tienda_id},
        headers=cliente_headers,
    )
    assert fav_tienda.status_code == 201, fav_tienda.text
    assert fav_tienda.json()["nombre"] == "Llavero de prueba favoritos"

    # Agregar dos veces el mismo item es idempotente (no duplica).
    fav_producto_otra_vez = client.post(
        "/api/v1/favoritos",
        json={"itemTipo": "producto", "itemId": slug},
        headers=cliente_headers,
    )
    assert fav_producto_otra_vez.status_code == 201, fav_producto_otra_vez.text

    listado = client.get("/api/v1/favoritos", headers=cliente_headers)
    assert listado.status_code == 200, listado.text
    items = listado.json()
    assert len(items) == 2
    tipos = {item["itemTipo"] for item in items}
    assert tipos == {"producto", "tienda"}

    # Sin autenticación no se puede ver ni agregar.
    sin_auth = client.get("/api/v1/favoritos")
    assert sin_auth.status_code == 401

    # Quitar un favorito.
    eliminar = client.delete(f"/api/v1/favoritos/producto/{slug}", headers=cliente_headers)
    assert eliminar.status_code == 204

    listado_tras_eliminar = client.get("/api/v1/favoritos", headers=cliente_headers)
    assert len(listado_tras_eliminar.json()) == 1
    assert listado_tras_eliminar.json()[0]["itemTipo"] == "tienda"

    # Quitar algo que no existe da 404.
    eliminar_inexistente = client.delete(f"/api/v1/favoritos/producto/{slug}", headers=cliente_headers)
    assert eliminar_inexistente.status_code == 404


def test_favoritos_son_privados_por_cliente() -> None:
    admin_headers = _admin_headers()
    cliente_1 = _registrar_cliente("favoritos-cliente1@example.com")
    cliente_2 = _registrar_cliente("favoritos-cliente2@example.com")

    producto = client.post(
        "/api/v1/catalogo",
        json={
            "nombre": "Trofeo de prueba favoritos privados",
            "categoriaSlug": "trofeos",
            "precioDesde": 5000,
        },
        headers=admin_headers,
    )
    assert producto.status_code == 201, producto.text
    slug = producto.json()["slug"]

    agregar = client.post(
        "/api/v1/favoritos",
        json={"itemTipo": "producto", "itemId": slug},
        headers=cliente_1,
    )
    assert agregar.status_code == 201, agregar.text

    listado_cliente_2 = client.get("/api/v1/favoritos", headers=cliente_2)
    assert listado_cliente_2.status_code == 200
    assert listado_cliente_2.json() == []
