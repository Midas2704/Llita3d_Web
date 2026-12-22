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
            "nombre": "Cliente volumen",
            "email": email,
            "telefono": "+56911114444",
            "password": "Prueba123",
        },
    )
    assert response.status_code == 201, response.text
    datos = response.json()
    verificacion = client.get(
        "/api/v1/clientes/verificar-email", params={"token": datos["tokenVerificacion"]}
    )
    assert verificacion.status_code == 200, verificacion.text
    return datos


def test_tramos_sembrados_visibles_en_publico() -> None:
    respuesta = client.get("/api/v1/configuracion/descuentos-volumen")
    assert respuesta.status_code == 200
    cantidades = sorted(t["cantidadMinima"] for t in respuesta.json())
    assert cantidades == [5, 10, 20]


def test_compra_directa_aplica_descuento_por_volumen() -> None:
    registro = _registrar_cliente("volumen@example.com")
    headers = {"Authorization": f"Bearer {registro['access_token']}"}

    compra = client.post(
        "/api/v1/pedidos/compra-directa",
        json={
            "productoSlug": "llavero-nfc-digital",
            "productoNombre": "Llavero NFC digital",
            "cantidad": 10,
            "precioUnitario": 1000,
        },
        headers=headers,
    )
    assert compra.status_code == 201, compra.text
    pedido = compra.json()
    # 10 unidades -> tramo de 10% (segundo tramo sembrado en la migración 0035).
    assert pedido["total"] == 9000.0


def test_crud_tramo_como_admin() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}

    creado = client.post(
        "/api/v1/configuracion/descuentos-volumen",
        json={"cantidadMinima": 50, "porcentaje": 20, "activo": True},
        headers=headers,
    )
    assert creado.status_code == 201, creado.text
    tramo = creado.json()

    actualizado = client.put(
        f"/api/v1/configuracion/descuentos-volumen/{tramo['id']}",
        json={"cantidadMinima": 50, "porcentaje": 25, "activo": False},
        headers=headers,
    )
    assert actualizado.status_code == 200
    assert actualizado.json()["porcentaje"] == 25.0

    eliminado = client.delete(
        f"/api/v1/configuracion/descuentos-volumen/{tramo['id']}", headers=headers
    )
    assert eliminado.status_code == 204
