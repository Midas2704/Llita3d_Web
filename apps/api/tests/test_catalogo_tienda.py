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
    assert len(productos) == 14
    assert any(p["slug"] == "medalla-simple" for p in productos)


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


def test_marcar_producto_como_destacado_en_home() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    creado = client.post(
        "/api/v1/catalogo",
        headers=headers,
        json={"nombre": "Producto destacable", "categoriaSlug": "pruebas", "precioDesde": 1000},
    )
    assert creado.status_code == 201, creado.text
    slug = creado.json()["slug"]
    assert creado.json()["destacado"] is False

    marcado = client.patch(f"/api/v1/catalogo/{slug}", headers=headers, json={"destacado": True})
    assert marcado.status_code == 200
    assert marcado.json()["destacado"] is True

    listado = client.get("/api/v1/catalogo")
    assert any(p["slug"] == slug and p["destacado"] for p in listado.json())

    client.delete(f"/api/v1/catalogo/{slug}", headers=headers)


def test_ocultar_producto_de_catalogo_sin_borrarlo() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    creado = client.post(
        "/api/v1/catalogo",
        headers=headers,
        json={"nombre": "Producto ocultable", "categoriaSlug": "pruebas", "precioDesde": 1000},
    )
    assert creado.status_code == 201, creado.text
    slug = creado.json()["slug"]
    assert creado.json()["visible"] is True

    ocultado = client.patch(f"/api/v1/catalogo/{slug}", headers=headers, json={"visible": False})
    assert ocultado.status_code == 200
    assert ocultado.json()["visible"] is False

    # El producto oculto sigue existiendo (no se borra) y sigue devolviendo sus datos.
    detalle = client.get(f"/api/v1/catalogo/{slug}")
    assert detalle.status_code == 200
    assert detalle.json()["visible"] is False

    mostrado = client.patch(f"/api/v1/catalogo/{slug}", headers=headers, json={"visible": True})
    assert mostrado.status_code == 200
    assert mostrado.json()["visible"] is True

    client.delete(f"/api/v1/catalogo/{slug}", headers=headers)


def test_ocultar_producto_de_tienda_sin_borrarlo() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}

    creado = client.post(
        "/api/v1/tienda",
        headers=headers,
        json={"nombre": "Llavero ocultable", "categoriaSlug": "llaveros", "precio": 1200, "stock": 5},
    )
    assert creado.status_code == 201, creado.text
    producto_id = creado.json()["id"]
    assert creado.json()["visible"] is True

    ocultado = client.patch(
        f"/api/v1/tienda/{producto_id}", headers=headers, json={"visible": False}
    )
    assert ocultado.status_code == 200
    assert ocultado.json()["visible"] is False

    # Sigue existiendo (no se borra) aunque esté oculto.
    detalle = client.get(f"/api/v1/tienda/{producto_id}")
    assert detalle.status_code == 200
    assert detalle.json()["visible"] is False

    client.delete(f"/api/v1/tienda/{producto_id}", headers=headers)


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


def test_descuento_por_producto_en_catalogo() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}

    creado = client.post(
        "/api/v1/catalogo",
        headers=headers,
        json={
            "nombre": "Producto con descuento",
            "categoriaSlug": "pruebas",
            "precioDesde": 10000,
            "precioOriginal": 10000,
            "descuentoPct": 20,
        },
    )
    assert creado.status_code == 201, creado.text
    slug = creado.json()["slug"]
    assert creado.json()["precioDesde"] == 8000
    assert creado.json()["precioOriginal"] == 10000
    assert creado.json()["descuentoPct"] == 20

    publico = next(p for p in client.get("/api/v1/catalogo").json() if p["slug"] == slug)
    assert publico["precioDesde"] == 8000

    sin_descuento = client.patch(
        f"/api/v1/catalogo/{slug}", headers=headers, json={"descuentoPct": 0}
    )
    assert sin_descuento.status_code == 200
    assert sin_descuento.json()["precioDesde"] == 10000

    client.delete(f"/api/v1/catalogo/{slug}", headers=headers)


def test_descuento_por_producto_en_tienda() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}

    creado = client.post(
        "/api/v1/tienda",
        headers=headers,
        json={
            "nombre": "Llavero con descuento",
            "categoriaSlug": "llaveros",
            "precio": 2000,
            "precioOriginal": 2000,
            "descuentoPct": 25,
            "stock": 10,
        },
    )
    assert creado.status_code == 201, creado.text
    assert creado.json()["precio"] == 1500
    producto_id = creado.json()["id"]

    actualizado = client.patch(
        f"/api/v1/tienda/{producto_id}", headers=headers, json={"descuentoPct": 50}
    )
    assert actualizado.status_code == 200, actualizado.text
    assert actualizado.json()["precio"] == 1000


def test_badge_producto_nuevo_en_catalogo_y_tienda() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}

    nuevo_catalogo = client.post(
        "/api/v1/catalogo",
        headers=headers,
        json={"nombre": "Producto recién publicado", "categoriaSlug": "pruebas", "precioDesde": 1000},
    )
    assert nuevo_catalogo.status_code == 201, nuevo_catalogo.text
    assert nuevo_catalogo.json()["esNuevo"] is True
    slug = nuevo_catalogo.json()["slug"]
    publico = next(p for p in client.get("/api/v1/catalogo").json() if p["slug"] == slug)
    assert publico["esNuevo"] is True
    client.delete(f"/api/v1/catalogo/{slug}", headers=headers)

    nuevo_tienda = client.post(
        "/api/v1/tienda",
        headers=headers,
        json={"nombre": "Llavero recién publicado", "categoriaSlug": "llaveros", "precio": 1000, "stock": 10},
    )
    assert nuevo_tienda.status_code == 201, nuevo_tienda.text
    assert nuevo_tienda.json()["esNuevo"] is True
    producto_id = nuevo_tienda.json()["id"]
    publico_tienda = next(p for p in client.get("/api/v1/tienda").json() if p["id"] == producto_id)
    assert publico_tienda["esNuevo"] is True
    client.delete(f"/api/v1/tienda/{producto_id}", headers=headers)


def test_badge_stock_bajo_y_agotado_en_tienda() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}

    bajo = client.post(
        "/api/v1/tienda",
        headers=headers,
        json={"nombre": "Llavero con poco stock", "categoriaSlug": "llaveros", "precio": 1000, "stock": 3},
    )
    assert bajo.status_code == 201, bajo.text
    assert bajo.json()["stockBajo"] is True

    alto = client.post(
        "/api/v1/tienda",
        headers=headers,
        json={"nombre": "Llavero con stock normal", "categoriaSlug": "llaveros", "precio": 1000, "stock": 20},
    )
    assert alto.status_code == 201, alto.text
    assert alto.json()["stockBajo"] is False

    agotado = client.post(
        "/api/v1/tienda",
        headers=headers,
        json={
            "nombre": "Llavero agotado",
            "categoriaSlug": "llaveros",
            "precio": 1000,
            "stock": 0,
            "estado": "AGOTADO",
        },
    )
    assert agotado.status_code == 201, agotado.text
    assert agotado.json()["stockBajo"] is True
    assert agotado.json()["estado"] == "AGOTADO"

    for producto_id in (bajo.json()["id"], alto.json()["id"], agotado.json()["id"]):
        client.delete(f"/api/v1/tienda/{producto_id}", headers=headers)


def test_badge_popular_calculado_desde_pedidos() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}

    creado = client.post(
        "/api/v1/catalogo",
        headers=headers,
        json={"nombre": "Producto muy pedido", "categoriaSlug": "pruebas", "precioDesde": 1000},
    )
    assert creado.status_code == 201, creado.text
    slug = creado.json()["slug"]
    assert creado.json()["esPopular"] is False

    email = "comprador.popular@example.com"
    _registrar_cliente(email)
    pedido = client.post(
        "/api/v1/pedidos",
        headers=headers,
        json={
            "clienteEmail": email,
            "productoSlug": slug,
            "productoNombre": "Producto muy pedido",
            "cantidad": 500,
        },
    )
    assert pedido.status_code == 201, pedido.text

    publico = next(p for p in client.get("/api/v1/catalogo").json() if p["slug"] == slug)
    assert publico["esPopular"] is True

    client.delete(f"/api/v1/catalogo/{slug}", headers=headers)
