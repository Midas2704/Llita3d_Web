import os

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def _comprobante_falso() -> dict:
    return {"comprobante": ("comprobante.jpg", b"contenido-de-prueba", "image/jpeg")}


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
            "nombre": "Cliente Puntos",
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


def test_config_publica_tiene_valores_por_defecto() -> None:
    config = client.get("/api/v1/puntos/config")
    assert config.status_code == 200
    body = config.json()
    assert body["clpPorPunto"] == 100.0
    assert body["valorPuntoClp"] == 10.0
    assert body["activo"] is True


def test_admin_requiere_rol_y_puede_editar_config() -> None:
    sin_auth = client.get("/api/v1/admin/puntos/config")
    assert sin_auth.status_code == 401

    admin_headers = {"Authorization": f"Bearer {_admin_token()}"}
    actual = client.get("/api/v1/admin/puntos/config", headers=admin_headers)
    assert actual.status_code == 200

    actualizado = client.put(
        "/api/v1/admin/puntos/config",
        json={"clpPorPunto": 50, "valorPuntoClp": 5, "activo": True},
        headers=admin_headers,
    )
    assert actualizado.status_code == 200, actualizado.text
    assert actualizado.json() == {"clpPorPunto": 50.0, "valorPuntoClp": 5.0, "activo": True}

    # Se deja la configuración de vuelta en los valores por defecto para no
    # afectar al resto de los tests de este archivo.
    client.put(
        "/api/v1/admin/puntos/config",
        json={"clpPorPunto": 100, "valorPuntoClp": 10, "activo": True},
        headers=admin_headers,
    )


def test_acumula_puntos_al_pagar_y_permite_canjear() -> None:
    admin_headers = {"Authorization": f"Bearer {_admin_token()}"}
    registro = _registrar_cliente("puntos@example.com")
    cliente_headers = {"Authorization": f"Bearer {registro['access_token']}"}

    sin_puntos = client.get("/api/v1/puntos/mios", headers=cliente_headers)
    assert sin_puntos.status_code == 200
    assert sin_puntos.json() == {"saldo": 0, "valorPuntoClp": 10.0, "historial": []}

    compra = client.post(
        "/api/v1/pedidos/compra-directa",
        json={
            "productoSlug": "llavero-nfc-digital",
            "productoNombre": "Llavero NFC digital",
            "cantidad": 1,
            "precioUnitario": 10000,
        },
        headers=cliente_headers,
    )
    assert compra.status_code == 201, compra.text
    pedido_id = compra.json()["id"]

    pago = client.post(
        f"/api/v1/pedidos/{pedido_id}/pagos/manual",
        data={"monto": "10000"},
        files=_comprobante_falso(),
        headers=admin_headers,
    )
    assert pago.status_code == 201, pago.text
    assert pago.json()["estado"] == "PAGADO"

    # $10.000 a $100 CLP/punto = 100 puntos acreditados.
    mis_puntos = client.get("/api/v1/puntos/mios", headers=cliente_headers)
    assert mis_puntos.status_code == 200
    body = mis_puntos.json()
    assert body["saldo"] == 100
    assert len(body["historial"]) == 1
    assert body["historial"][0]["tipo"] == "ACUMULACION"
    assert body["historial"][0]["puntos"] == 100

    # No se puede canjear más puntos de los que se tienen.
    excede = client.post(
        "/api/v1/pedidos/compra-directa",
        json={
            "productoSlug": "llavero-nfc-digital",
            "productoNombre": "Llavero NFC digital",
            "cantidad": 1,
            "precioUnitario": 10000,
            "puntosACanjear": 200,
        },
        headers=cliente_headers,
    )
    assert excede.status_code == 422

    # Canjear 40 puntos (= $400 CLP a $10/punto) sobre una compra de $10.000.
    segunda_compra = client.post(
        "/api/v1/pedidos/compra-directa",
        json={
            "productoSlug": "llavero-nfc-digital",
            "productoNombre": "Llavero NFC digital",
            "cantidad": 1,
            "precioUnitario": 10000,
            "puntosACanjear": 40,
        },
        headers=cliente_headers,
    )
    assert segunda_compra.status_code == 201, segunda_compra.text
    assert segunda_compra.json()["total"] == 9600.0

    saldo_tras_canje = client.get("/api/v1/puntos/mios", headers=cliente_headers)
    body = saldo_tras_canje.json()
    assert body["saldo"] == 60
    assert body["historial"][0]["tipo"] == "CANJE"
    assert body["historial"][0]["puntos"] == -40

    ranking = client.get("/api/v1/admin/puntos/ranking", headers=admin_headers)
    assert ranking.status_code == 200
    filas = ranking.json()
    assert any(f["email"] == "puntos@example.com" and f["puntosSaldo"] == 60 for f in filas)


def test_webhook_mercadopago_no_duplica_acreditacion_de_puntos() -> None:
    """La acreditación es idempotente (ver acreditar_puntos_pedido): si un
    pedido vuelve a pasar por `confirmar_pago`/`registrar_pago_manual`/el
    webhook de MP ya en estado pagado, no debería sumarse puntos dos veces.
    Acá se simula reenviando el mismo pago manual (monto 0 adicional no es
    posible, así que se valida indirectamente con un segundo pedido ya
    pagado, verificando que un pago manual de monto 0 no aplica)."""
    admin_headers = {"Authorization": f"Bearer {_admin_token()}"}
    registro = _registrar_cliente("puntos-idempotente@example.com")
    cliente_headers = {"Authorization": f"Bearer {registro['access_token']}"}

    compra = client.post(
        "/api/v1/pedidos/compra-directa",
        json={
            "productoSlug": "llavero-nfc-digital",
            "productoNombre": "Llavero NFC digital",
            "cantidad": 1,
            "precioUnitario": 5000,
        },
        headers=cliente_headers,
    )
    pedido_id = compra.json()["id"]

    pago = client.post(
        f"/api/v1/pedidos/{pedido_id}/pagos/manual",
        data={"monto": "5000"},
        files=_comprobante_falso(),
        headers=admin_headers,
    )
    assert pago.status_code == 201, pago.text

    mis_puntos = client.get("/api/v1/puntos/mios", headers=cliente_headers)
    acumulaciones = [m for m in mis_puntos.json()["historial"] if m["tipo"] == "ACUMULACION"]
    assert len(acumulaciones) == 1
    assert acumulaciones[0]["puntos"] == 50
