from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def _registrar_cliente(email: str, codigo_referido: str | None = None) -> dict:
    payload = {
        "nombre": "Cliente referido",
        "email": email,
        "telefono": "+56911114444",
        "password": "Prueba123",
    }
    if codigo_referido is not None:
        payload["codigoReferido"] = codigo_referido
    response = client.post("/api/v1/clientes/registro", json=payload)
    assert response.status_code == 201, response.text
    datos = response.json()
    verificacion = client.get(
        "/api/v1/clientes/verificar-email", params={"token": datos["tokenVerificacion"]}
    )
    assert verificacion.status_code == 200, verificacion.text
    return datos


def test_registro_genera_codigo_referido_unico() -> None:
    a = _registrar_cliente("referido.codigo.a@example.com")
    b = _registrar_cliente("referido.codigo.b@example.com")
    assert a["cliente"]["codigoReferido"]
    assert b["cliente"]["codigoReferido"]
    assert a["cliente"]["codigoReferido"] != b["cliente"]["codigoReferido"]


def test_registro_con_codigo_invalido_devuelve_422() -> None:
    response = client.post(
        "/api/v1/clientes/registro",
        json={
            "nombre": "Cliente",
            "email": "referido.invalido@example.com",
            "telefono": "+56911114444",
            "password": "Prueba123",
            "codigoReferido": "NO-EXISTE",
        },
    )
    assert response.status_code == 422


def test_compra_directa_con_codigo_referido_aplica_descuento() -> None:
    referidor = _registrar_cliente("referidor.directa@example.com")
    codigo = referidor["cliente"]["codigoReferido"]

    referido = _registrar_cliente("referido.directa@example.com")
    headers = {"Authorization": f"Bearer {referido['access_token']}"}

    compra = client.post(
        "/api/v1/pedidos/compra-directa",
        json={
            "productoSlug": "llavero-nfc-digital",
            "productoNombre": "Llavero NFC digital",
            "cantidad": 2,
            "precioUnitario": 10000,
            "codigoReferido": codigo,
        },
        headers=headers,
    )
    assert compra.status_code == 201, compra.text
    pedido = compra.json()
    assert pedido["total"] == 19000.0  # 20000 con 5% de descuento

    referidor_headers = {"Authorization": f"Bearer {referidor['access_token']}"}
    mis_referidos = client.get("/api/v1/clientes/me/referidos", headers=referidor_headers)
    assert mis_referidos.status_code == 200
    data = mis_referidos.json()
    assert data["descuentosAplicados"] == 1
    assert len(data["referidos"]) == 1
    assert data["referidos"][0]["email"] == "referido.directa@example.com"
    assert data["referidos"][0]["descuentoAplicado"] is True


def test_codigo_referido_invalido_al_comprar_devuelve_422() -> None:
    cliente = _registrar_cliente("referido.malcodigo@example.com")
    headers = {"Authorization": f"Bearer {cliente['access_token']}"}

    compra = client.post(
        "/api/v1/pedidos/compra-directa",
        json={
            "productoSlug": "llavero-nfc-digital",
            "productoNombre": "Llavero NFC digital",
            "cantidad": 1,
            "precioUnitario": 5000,
            "codigoReferido": "NO-EXISTE",
        },
        headers=headers,
    )
    assert compra.status_code == 422


def test_no_se_puede_usar_el_propio_codigo() -> None:
    cliente = _registrar_cliente("referido.propio@example.com")
    codigo = cliente["cliente"]["codigoReferido"]
    headers = {"Authorization": f"Bearer {cliente['access_token']}"}

    compra = client.post(
        "/api/v1/pedidos/compra-directa",
        json={
            "productoSlug": "llavero-nfc-digital",
            "productoNombre": "Llavero NFC digital",
            "cantidad": 1,
            "precioUnitario": 5000,
            "codigoReferido": codigo,
        },
        headers=headers,
    )
    assert compra.status_code == 422


def test_descuento_referido_se_aplica_solo_una_vez() -> None:
    referidor = _registrar_cliente("referidor.unavez@example.com")
    codigo = referidor["cliente"]["codigoReferido"]
    referido = _registrar_cliente("referido.unavez@example.com")
    headers = {"Authorization": f"Bearer {referido['access_token']}"}

    primera = client.post(
        "/api/v1/pedidos/compra-directa",
        json={
            "productoSlug": "llavero-nfc-digital",
            "productoNombre": "Llavero NFC digital",
            "cantidad": 1,
            "precioUnitario": 10000,
            "codigoReferido": codigo,
        },
        headers=headers,
    )
    assert primera.status_code == 201
    assert primera.json()["total"] == 9500.0

    segunda = client.post(
        "/api/v1/pedidos/compra-directa",
        json={
            "productoSlug": "llavero-nfc-digital",
            "productoNombre": "Llavero NFC digital",
            "cantidad": 1,
            "precioUnitario": 10000,
            "codigoReferido": codigo,
        },
        headers=headers,
    )
    assert segunda.status_code == 201
    assert segunda.json()["total"] == 10000.0


def test_codigo_referido_en_registro_se_aplica_automaticamente_en_primera_compra() -> None:
    referidor = _registrar_cliente("referidor.registro@example.com")
    codigo = referidor["cliente"]["codigoReferido"]
    referido = _registrar_cliente("referido.registro@example.com", codigo_referido=codigo)
    assert referido["cliente"].get("codigoReferido")

    headers = {"Authorization": f"Bearer {referido['access_token']}"}
    compra = client.post(
        "/api/v1/pedidos/compra-directa",
        json={
            "productoSlug": "llavero-nfc-digital",
            "productoNombre": "Llavero NFC digital",
            "cantidad": 1,
            "precioUnitario": 8000,
        },
        headers=headers,
    )
    assert compra.status_code == 201, compra.text
    assert compra.json()["total"] == 7600.0


def test_compra_carrito_con_codigo_referido_aplica_descuento() -> None:
    referidor = _registrar_cliente("referidor.carrito@example.com")
    codigo = referidor["cliente"]["codigoReferido"]
    referido = _registrar_cliente("referido.carrito@example.com")
    headers = {"Authorization": f"Bearer {referido['access_token']}"}

    compra = client.post(
        "/api/v1/pedidos/compra-carrito",
        json={
            "items": [
                {
                    "productoSlug": "llavero-nfc-digital",
                    "productoNombre": "Llavero NFC digital",
                    "cantidad": 1,
                    "precioUnitario": 10000,
                }
            ],
            "codigoReferido": codigo,
        },
        headers=headers,
    )
    assert compra.status_code == 201, compra.text
    assert compra.json()["total"] == 9500.0
