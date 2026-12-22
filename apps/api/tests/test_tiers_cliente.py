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
    assert response.status_code == 200, response.text
    return response.json()["access_token"]


def _registrar_cliente(email: str) -> dict:
    response = client.post(
        "/api/v1/clientes/registro",
        json={
            "nombre": "Cliente tiers",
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


def test_tiers_publicos_incluyen_la_semilla() -> None:
    respuesta = client.get("/api/v1/tiers")
    assert respuesta.status_code == 200
    nombres = {t["nombre"] for t in respuesta.json()}
    assert {"Normal", "Club", "VIP"}.issubset(nombres)


def test_tiers_requiere_rol_para_gestionar() -> None:
    assert (
        client.post(
            "/api/v1/admin/tiers",
            json={"nombre": "X", "descuentoPorcentaje": 5, "descripcion": "", "colorBadge": "#111111"},
        ).status_code
        == 401
    )


def test_crear_actualizar_y_eliminar_tier() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    creado = client.post(
        "/api/v1/admin/tiers",
        headers=headers,
        json={
            "nombre": "Oro",
            "descuentoPorcentaje": 20,
            "descripcion": "Tier de prueba",
            "colorBadge": "#AABBCC",
            "activo": True,
            "orden": 9,
        },
    )
    assert creado.status_code == 201, creado.text
    tier = creado.json()
    assert tier["descuentoPorcentaje"] == 20

    actualizado = client.put(
        f"/api/v1/admin/tiers/{tier['id']}",
        headers=headers,
        json={
            "nombre": "Oro",
            "descuentoPorcentaje": 25,
            "descripcion": "Actualizado",
            "colorBadge": "#AABBCC",
            "activo": True,
            "orden": 9,
        },
    )
    assert actualizado.status_code == 200, actualizado.text
    assert actualizado.json()["descuentoPorcentaje"] == 25

    eliminado = client.delete(f"/api/v1/admin/tiers/{tier['id']}", headers=headers)
    assert eliminado.status_code == 204


def test_asignar_tier_aplica_descuento_en_compra_directa() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    registro = _registrar_cliente("club@example.com")
    cliente_id = registro["cliente"]["id"]
    cliente_headers = {"Authorization": f"Bearer {registro['access_token']}"}

    club = next(t for t in client.get("/api/v1/tiers").json() if t["nombre"] == "Club")

    asignado = client.put(
        f"/api/v1/admin/clientes/{cliente_id}/tier",
        headers=headers,
        json={"tierId": club["id"], "descuentoPersonalizadoPct": None, "nombreOrganizacion": ""},
    )
    assert asignado.status_code == 200, asignado.text
    cliente_resp = asignado.json()
    assert cliente_resp["tier"]["nombre"] == "Club"
    assert cliente_resp["descuentoEfectivoPct"] == club["descuentoPorcentaje"]
    assert len(cliente_resp["tierHistorial"]) == 1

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
    pedido = compra.json()
    esperado = round(10000 * (1 - club["descuentoPorcentaje"] / 100), 2)
    assert pedido["total"] == esperado


def test_descuento_personalizado_sobrescribe_el_del_tier() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    registro = _registrar_cliente("negociado@example.com")
    cliente_id = registro["cliente"]["id"]
    cliente_headers = {"Authorization": f"Bearer {registro['access_token']}"}

    club = next(t for t in client.get("/api/v1/tiers").json() if t["nombre"] == "Club")

    asignado = client.put(
        f"/api/v1/admin/clientes/{cliente_id}/tier",
        headers=headers,
        json={
            "tierId": club["id"],
            "descuentoPersonalizadoPct": 70,
            "nombreOrganizacion": "Club Alto Fontova Sport",
        },
    )
    assert asignado.status_code == 200, asignado.text
    cliente_resp = asignado.json()
    assert cliente_resp["descuentoEfectivoPct"] == 70
    assert cliente_resp["nombreOrganizacion"] == "Club Alto Fontova Sport"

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
    assert compra.json()["total"] == 3000.0
