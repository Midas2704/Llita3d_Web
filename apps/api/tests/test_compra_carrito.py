from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def _registrar_cliente(email: str) -> dict:
    response = client.post(
        "/api/v1/clientes/registro",
        json={
            "nombre": "Cliente carrito",
            "email": email,
            "telefono": "+56911113333",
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


def test_compra_carrito_con_varios_productos() -> None:
    registro = _registrar_cliente("carrito@example.com")
    cliente_headers = {"Authorization": f"Bearer {registro['access_token']}"}

    compra = client.post(
        "/api/v1/pedidos/compra-carrito",
        json={
            "items": [
                {
                    "productoSlug": "llavero-nfc-digital",
                    "productoNombre": "Llavero NFC digital",
                    "cantidad": 2,
                    "precioUnitario": 5000,
                },
                {
                    "productoSlug": "pin-personalizado",
                    "productoNombre": "Pin personalizado",
                    "cantidad": 3,
                    "precioUnitario": 2000,
                },
            ]
        },
        headers=cliente_headers,
    )
    assert compra.status_code == 201, compra.text
    pedido = compra.json()
    assert pedido["estado"] == "COTIZADO"
    # 5 unidades en total -> tramo de descuento por volumen sembrado en la
    # migración 0035 (5+ unidades: 5% dcto). $16.000 * 0.95 = $15.200.
    assert pedido["total"] == 15200.0
    assert pedido["cantidad"] == 5
    assert pedido["productoNombre"] == "Llavero NFC digital y 1 producto(s) más"
    assert len(pedido["items"]) == 2
    subtotales = sorted(item["subtotal"] for item in pedido["items"])
    assert subtotales == [6000.0, 10000.0]


def test_compra_carrito_un_solo_producto_usa_su_nombre() -> None:
    registro = _registrar_cliente("carrito-single@example.com")
    cliente_headers = {"Authorization": f"Bearer {registro['access_token']}"}

    compra = client.post(
        "/api/v1/pedidos/compra-carrito",
        json={
            "items": [
                {
                    "productoSlug": "medalla-simple",
                    "productoNombre": "Medalla Simple",
                    "cantidad": 1,
                    "precioUnitario": 3500,
                }
            ]
        },
        headers=cliente_headers,
    )
    assert compra.status_code == 201, compra.text
    pedido = compra.json()
    assert pedido["productoNombre"] == "Medalla Simple"
    assert pedido["productoSlug"] == "medalla-simple"
    assert len(pedido["items"]) == 1


def test_compra_carrito_requiere_al_menos_un_item() -> None:
    registro = _registrar_cliente("carrito-vacio@example.com")
    cliente_headers = {"Authorization": f"Bearer {registro['access_token']}"}

    compra = client.post(
        "/api/v1/pedidos/compra-carrito",
        json={"items": []},
        headers=cliente_headers,
    )
    assert compra.status_code == 422
