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
            "nombre": "Cliente Fidelización",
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


def _comprar_y_entregar(cliente_headers: dict, staff_headers: dict) -> str:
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
    assert compra.status_code == 201, compra.text
    pedido_id = compra.json()["id"]

    listo = client.patch(
        f"/api/v1/pedidos/{pedido_id}/estado", json={"estado": "LISTO"}, headers=staff_headers
    )
    assert listo.status_code == 200, listo.text

    recibido = client.post(f"/api/v1/pedidos/{pedido_id}/recibir", headers=cliente_headers)
    assert recibido.status_code == 200, recibido.text
    return pedido_id


def test_config_fidelizacion_requiere_superadmin() -> None:
    sin_auth = client.get("/api/v1/admin/fidelizacion/config")
    assert sin_auth.status_code == 401


def test_sello_se_acredita_y_recompensa_se_genera() -> None:
    admin_token = _admin_token()
    staff_headers = {"Authorization": f"Bearer {admin_token}"}

    # Activa el programa con 2 sellos por recompensa.
    config = client.put(
        "/api/v1/admin/fidelizacion/config",
        json={
            "activa": True,
            "sellosParaRecompensa": 2,
            "tipoRecompensa": "DESCUENTO_10PCT",
            "descripcionRecompensa": "10% de descuento en tu próximo pedido",
            "mostrarProgresoPublico": True,
        },
        headers=staff_headers,
    )
    assert config.status_code == 200, config.text
    assert config.json()["sellosParaRecompensa"] == 2

    config_publica = client.get("/api/v1/fidelizacion/config")
    assert config_publica.status_code == 200
    assert config_publica.json()["activa"] is True

    registro = _registrar_cliente("fideliza@example.com")
    cliente_headers = {"Authorization": f"Bearer {registro['access_token']}"}

    # Sin tarjeta todavía.
    mi_tarjeta = client.get("/api/v1/fidelizacion/mi-tarjeta", headers=cliente_headers)
    assert mi_tarjeta.status_code == 200
    assert mi_tarjeta.json()["tieneTarjeta"] is False

    _comprar_y_entregar(cliente_headers, staff_headers)
    tras_primer_sello = client.get("/api/v1/fidelizacion/mi-tarjeta", headers=cliente_headers)
    body = tras_primer_sello.json()
    assert body["tieneTarjeta"] is True
    assert body["sellosActuales"] == 1
    assert body["recompensasGanadas"] == 0

    _comprar_y_entregar(cliente_headers, staff_headers)
    tras_segundo_sello = client.get("/api/v1/fidelizacion/mi-tarjeta", headers=cliente_headers)
    body = tras_segundo_sello.json()
    assert body["sellosActuales"] == 0, "los sellos se resetean al completar la tarjeta"
    assert body["recompensasGanadas"] == 1
    assert len(body["recompensas"]) == 1
    recompensa = body["recompensas"][0]
    assert recompensa["canjeada"] is False
    assert recompensa["numeroRecompensa"] == 1

    # Admin ve la tarjeta en el listado, con 1 recompensa pendiente.
    tarjetas = client.get(
        "/api/v1/admin/fidelizacion/tarjetas",
        params={"con_recompensas_pendientes": True},
        headers=staff_headers,
    )
    assert tarjetas.status_code == 200
    filas = tarjetas.json()
    assert len(filas) == 1
    tarjeta_id = filas[0]["id"]
    assert filas[0]["recompensasPendientes"] == 1

    # Canjear la recompensa.
    canjear = client.post(
        f"/api/v1/admin/fidelizacion/tarjetas/{tarjeta_id}/canjear-recompensa",
        json={"numeroRecompensa": 1},
        headers=staff_headers,
    )
    assert canjear.status_code == 200, canjear.text
    assert canjear.json()["recompensasCanjeadas"] == 1
    assert canjear.json()["recompensasPendientes"] == 0

    # No se puede canjear dos veces.
    canjear_de_nuevo = client.post(
        f"/api/v1/admin/fidelizacion/tarjetas/{tarjeta_id}/canjear-recompensa",
        json={"numeroRecompensa": 1},
        headers=staff_headers,
    )
    assert canjear_de_nuevo.status_code == 409

    # Ajuste manual de sellos (solo SUPERADMIN).
    ajuste = client.post(
        f"/api/v1/admin/fidelizacion/tarjetas/{tarjeta_id}/ajustar-sellos",
        json={"delta": 1, "nota": "Corrección manual de prueba"},
        headers=staff_headers,
    )
    assert ajuste.status_code == 200, ajuste.text
    assert ajuste.json()["sellosActuales"] == 1


def test_sello_es_idempotente_si_pedido_ya_entregado() -> None:
    admin_token = _admin_token()
    staff_headers = {"Authorization": f"Bearer {admin_token}"}
    client.put(
        "/api/v1/admin/fidelizacion/config",
        json={
            "activa": True,
            "sellosParaRecompensa": 10,
            "tipoRecompensa": "DESCUENTO_10PCT",
            "descripcionRecompensa": "10% de descuento en tu próximo pedido",
            "mostrarProgresoPublico": True,
        },
        headers=staff_headers,
    )

    registro = _registrar_cliente("idempotente@example.com")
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
    client.patch(f"/api/v1/pedidos/{pedido_id}/estado", json={"estado": "LISTO"}, headers=staff_headers)
    client.post(f"/api/v1/pedidos/{pedido_id}/recibir", headers=cliente_headers)

    mi_tarjeta = client.get("/api/v1/fidelizacion/mi-tarjeta", headers=cliente_headers)
    assert mi_tarjeta.json()["sellosActuales"] == 1

    # Reintentar "recibir" el mismo pedido no debería ser posible (ya no está
    # LISTO), así que no hay forma de duplicar el sello por esta vía; esto
    # confirma que el estado actual solo tiene 1 sello.
    repetir = client.post(f"/api/v1/pedidos/{pedido_id}/recibir", headers=cliente_headers)
    assert repetir.status_code == 409

    mi_tarjeta_de_nuevo = client.get("/api/v1/fidelizacion/mi-tarjeta", headers=cliente_headers)
    assert mi_tarjeta_de_nuevo.json()["sellosActuales"] == 1
