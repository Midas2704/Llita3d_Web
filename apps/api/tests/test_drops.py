import os
from datetime import datetime, timedelta, timezone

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
    return datos["access_token"]


def _crear_drop(headers: dict, **overrides) -> dict:
    payload = {
        "titulo": "Figura edición limitada",
        "descripcion": "Solo 50 unidades esta semana.",
        "fotoUrl": "https://example.com/drop.jpg",
        "precio": 15000,
        "unidadesDisponibles": 5,
        "fechaLanzamiento": (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat(),
        "activo": False,
    }
    payload.update(overrides)
    response = client.post("/api/v1/admin/drops", headers=headers, json=payload)
    assert response.status_code == 201, response.text
    return response.json()


def test_sin_drop_activo_devuelve_404() -> None:
    response = client.get("/api/v1/drops/activo")
    assert response.status_code == 404


def test_crear_requiere_rol_admin() -> None:
    response = client.post(
        "/api/v1/admin/drops",
        json={
            "titulo": "x",
            "precio": 100,
            "unidadesDisponibles": 1,
            "fechaLanzamiento": datetime.now(timezone.utc).isoformat(),
        },
    )
    assert response.status_code == 401


def test_crear_por_defecto_no_queda_activo_ni_visible_publico() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    creado = _crear_drop(headers, titulo="Drop sin activar")
    assert creado["activo"] is False

    publico = client.get("/api/v1/drops/activo")
    assert publico.status_code == 404


def test_activar_un_drop_desactiva_los_demas() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    primero = _crear_drop(headers, titulo="Drop uno", activo=True)
    assert primero["activo"] is True

    segundo = _crear_drop(headers, titulo="Drop dos", activo=True)
    assert segundo["activo"] is True

    primero_actualizado = client.get("/api/v1/admin/drops", headers=headers).json()
    estado = {d["id"]: d["activo"] for d in primero_actualizado}
    assert estado[primero["id"]] is False
    assert estado[segundo["id"]] is True

    publico = client.get("/api/v1/drops/activo")
    assert publico.status_code == 200
    assert publico.json()["id"] == segundo["id"]


def test_actualizar_y_eliminar() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    drop = _crear_drop(headers, titulo="Drop a editar")

    actualizado = client.put(
        f"/api/v1/admin/drops/{drop['id']}", headers=headers, json={"precio": 20000}
    )
    assert actualizado.status_code == 200
    assert actualizado.json()["precio"] == 20000

    eliminado = client.delete(f"/api/v1/admin/drops/{drop['id']}", headers=headers)
    assert eliminado.status_code == 204

    listado = client.get("/api/v1/admin/drops", headers=headers).json()
    assert all(d["id"] != drop["id"] for d in listado)


def test_comprar_drop_activo_descuenta_stock_y_crea_pedido() -> None:
    admin_headers = {"Authorization": f"Bearer {_admin_token()}"}
    drop = _crear_drop(admin_headers, titulo="Drop a comprar", unidadesDisponibles=2, activo=True)

    token_cliente = _registrar_cliente("drops@example.com")
    cliente_headers = {"Authorization": f"Bearer {token_cliente}"}

    compra = client.post(
        "/api/v1/drops/activo/comprar", headers=cliente_headers, json={"cantidad": 2}
    )
    assert compra.status_code == 201, compra.text
    pedido = compra.json()
    assert pedido["estado"] == "COTIZADO"
    assert pedido["total"] == drop["precio"] * 2

    sin_stock = client.post(
        "/api/v1/drops/activo/comprar", headers=cliente_headers, json={"cantidad": 1}
    )
    assert sin_stock.status_code == 409

    listado = client.get("/api/v1/admin/drops", headers=admin_headers).json()
    actualizado = next(d for d in listado if d["id"] == drop["id"])
    assert actualizado["unidadesDisponibles"] == 0
    assert actualizado["unidadesVendidas"] == 2


def test_comprar_sin_drop_activo_devuelve_404() -> None:
    admin_headers = {"Authorization": f"Bearer {_admin_token()}"}
    for drop in client.get("/api/v1/admin/drops", headers=admin_headers).json():
        if drop["activo"]:
            client.put(f"/api/v1/admin/drops/{drop['id']}", headers=admin_headers, json={"activo": False})

    token_cliente = _registrar_cliente("sindrop@example.com")
    cliente_headers = {"Authorization": f"Bearer {token_cliente}"}
    response = client.post(
        "/api/v1/drops/activo/comprar", headers=cliente_headers, json={"cantidad": 1}
    )
    assert response.status_code == 404


def test_comprar_drop_no_lanzado_devuelve_409() -> None:
    admin_headers = {"Authorization": f"Bearer {_admin_token()}"}
    _crear_drop(
        admin_headers,
        titulo="Drop futuro",
        activo=True,
        fechaLanzamiento=(datetime.now(timezone.utc) + timedelta(days=1)).isoformat(),
    )

    token_cliente = _registrar_cliente("dropfuturo@example.com")
    cliente_headers = {"Authorization": f"Bearer {token_cliente}"}
    response = client.post(
        "/api/v1/drops/activo/comprar", headers=cliente_headers, json={"cantidad": 1}
    )
    assert response.status_code == 409
