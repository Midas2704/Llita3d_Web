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
            "nombre": "Cliente carrito",
            "email": email,
            "telefono": "+56911112222",
            "password": "Prueba123",
        },
    )
    login = client.post("/api/v1/clientes/login", json={"email": email, "password": "Prueba123"})
    return login.json()["access_token"]


def _crear_producto_tienda(nombre: str, stock: int) -> str:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    creado = client.post(
        "/api/v1/tienda",
        headers=headers,
        json={"nombre": nombre, "categoriaSlug": "llaveros", "precio": 1000, "stock": stock},
    )
    assert creado.status_code == 201, creado.text
    return creado.json()["id"]


def test_carrito_vacio_por_defecto() -> None:
    token = _registrar_cliente("carrito.vacio@example.com")
    respuesta = client.get("/api/v1/carrito", headers={"Authorization": f"Bearer {token}"})
    assert respuesta.status_code == 200
    assert respuesta.json() == []


def test_guardar_y_obtener_carrito() -> None:
    producto_id = _crear_producto_tienda("Llavero carrito", stock=10)
    token = _registrar_cliente("carrito.guardar@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    guardado = client.put(
        "/api/v1/carrito", headers=headers, json={"items": [{"productoId": producto_id, "cantidad": 3}]}
    )
    assert guardado.status_code == 200, guardado.text
    assert guardado.json() == [
        {
            "productoId": producto_id,
            "nombre": "Llavero carrito",
            "precio": 1000,
            "imagen": None,
            "cantidad": 3,
            "stockDisponible": 10,
        }
    ]

    obtenido = client.get("/api/v1/carrito", headers=headers)
    assert obtenido.status_code == 200
    assert obtenido.json()[0]["cantidad"] == 3


def test_guardar_carrito_reemplaza_el_anterior() -> None:
    producto_1 = _crear_producto_tienda("Llavero A", stock=10)
    producto_2 = _crear_producto_tienda("Llavero B", stock=10)
    token = _registrar_cliente("carrito.reemplazo@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    client.put(
        "/api/v1/carrito", headers=headers, json={"items": [{"productoId": producto_1, "cantidad": 1}]}
    )
    reemplazado = client.put(
        "/api/v1/carrito", headers=headers, json={"items": [{"productoId": producto_2, "cantidad": 2}]}
    )
    assert reemplazado.status_code == 200
    items = reemplazado.json()
    assert len(items) == 1
    assert items[0]["productoId"] == producto_2
    assert items[0]["cantidad"] == 2


def test_guardar_carrito_limita_cantidad_al_stock_y_descarta_productos_inexistentes() -> None:
    producto_id = _crear_producto_tienda("Llavero con poco stock", stock=2)
    token = _registrar_cliente("carrito.stock@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    guardado = client.put(
        "/api/v1/carrito",
        headers=headers,
        json={
            "items": [
                {"productoId": producto_id, "cantidad": 99},
                {"productoId": "tienda-no-existe", "cantidad": 1},
            ]
        },
    )
    assert guardado.status_code == 200, guardado.text
    items = guardado.json()
    assert len(items) == 1
    assert items[0]["productoId"] == producto_id
    assert items[0]["cantidad"] == 2


def test_carrito_requiere_sesion_de_cliente() -> None:
    sin_token = client.get("/api/v1/carrito")
    assert sin_token.status_code == 401

    staff_token = _admin_token()
    con_token_staff = client.put(
        "/api/v1/carrito", headers={"Authorization": f"Bearer {staff_token}"}, json={"items": []}
    )
    assert con_token_staff.status_code == 401
