import io
import os

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

IMAGEN_JPEG_1X1 = bytes.fromhex("ffd8ffe000104a46494600010100000100010000ffd9").ljust(64, b"\x00")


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


def _crear_figura(headers: dict, nombre: str = "Medalla simple") -> dict:
    respuesta = client.post(
        "/api/v1/stock-figuras",
        headers=headers,
        json={
            "nombre": nombre,
            "categoria": "Medallas",
            "material": "PLA",
            "color": "Dorado",
            "cantidadDisponible": 5,
        },
    )
    assert respuesta.status_code == 201, respuesta.text
    return respuesta.json()


def test_requiere_autenticacion() -> None:
    respuesta = client.get("/api/v1/stock-figuras")
    assert respuesta.status_code == 401


def test_crear_y_listar_figura() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    figura = _crear_figura(headers)
    assert figura["cantidadDisponible"] == 5

    listado = client.get("/api/v1/stock-figuras", headers=headers)
    assert listado.status_code == 200
    assert any(f["id"] == figura["id"] for f in listado.json())


def test_movimiento_entrada_salida_y_dano() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    figura = _crear_figura(headers, nombre="Trofeo copa")

    entrada = client.post(
        f"/api/v1/stock-figuras/{figura['id']}/movimiento",
        headers=headers,
        json={"tipo": "ENTRADA", "cantidad": 3, "motivo": "Impresión de lote nuevo"},
    )
    assert entrada.status_code == 201, entrada.text
    assert entrada.json()["cantidadDisponible"] == 8

    salida = client.post(
        f"/api/v1/stock-figuras/{figura['id']}/movimiento",
        headers=headers,
        json={"tipo": "SALIDA", "cantidad": 2, "motivo": "Usada en pedido"},
    )
    assert salida.status_code == 201, salida.text
    assert salida.json()["cantidadDisponible"] == 6

    dano = client.post(
        f"/api/v1/stock-figuras/{figura['id']}/movimiento",
        headers=headers,
        json={"tipo": "DANO", "cantidad": 1, "motivo": "Se rompió al desmoldar"},
    )
    assert dano.status_code == 201, dano.text
    assert dano.json()["cantidadDisponible"] == 5
    assert dano.json()["cantidadDanada"] == 1

    salida_excesiva = client.post(
        f"/api/v1/stock-figuras/{figura['id']}/movimiento",
        headers=headers,
        json={"tipo": "SALIDA", "cantidad": 99, "motivo": "no alcanza"},
    )
    assert salida_excesiva.status_code == 409

    movimientos = client.get(f"/api/v1/stock-figuras/{figura['id']}/movimientos", headers=headers)
    assert movimientos.status_code == 200
    assert len(movimientos.json()) == 3


def test_alerta_stock_bajo() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    figura = client.post(
        "/api/v1/stock-figuras",
        headers=headers,
        json={"nombre": "Llavero exclusivo bajo stock", "cantidadDisponible": 1},
    ).json()

    alertas = client.get("/api/v1/stock-figuras/alertas", headers=headers)
    assert alertas.status_code == 200
    assert any(f["id"] == figura["id"] for f in alertas.json())


def test_subir_foto_figura() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    figura = _crear_figura(headers, nombre="Figura con foto")

    archivo = io.BytesIO(IMAGEN_JPEG_1X1)
    respuesta = client.post(
        f"/api/v1/stock-figuras/{figura['id']}/foto",
        headers=headers,
        files={"foto": ("foto.jpg", archivo, "image/jpeg")},
    )
    assert respuesta.status_code == 200, respuesta.text
    assert respuesta.json()["fotoUrl"].startswith("/uploads/stock-figuras/")


def test_actualizar_y_eliminar_figura() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    figura = _crear_figura(headers, nombre="Figura editable")

    actualizada = client.put(
        f"/api/v1/stock-figuras/{figura['id']}", headers=headers, json={"nombre": "Figura renombrada"}
    )
    assert actualizada.status_code == 200
    assert actualizada.json()["nombre"] == "Figura renombrada"

    eliminada = client.delete(f"/api/v1/stock-figuras/{figura['id']}", headers=headers)
    assert eliminada.status_code == 204

    obtenida = client.get(f"/api/v1/stock-figuras/{figura['id']}", headers=headers)
    assert obtenida.status_code == 404
