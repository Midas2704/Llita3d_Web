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


def _crear_pedido_listo(headers: dict, email: str) -> tuple[str, str]:
    registro = client.post(
        "/api/v1/clientes/registro",
        json={
            "nombre": "Cliente retiro",
            "email": email,
            "telefono": "+56911113333",
            "password": "Prueba123",
        },
    )
    assert registro.status_code == 201, registro.text
    cliente_token = client.post(
        "/api/v1/clientes/login", json={"email": email, "password": "Prueba123"}
    ).json()["access_token"]

    pedido = client.post(
        "/api/v1/pedidos",
        headers=headers,
        json={
            "clienteEmail": email,
            "productoSlug": "medalla-circular-deportiva",
            "productoNombre": "Medalla circular deportiva",
            "cantidad": 2,
        },
    )
    assert pedido.status_code == 201, pedido.text
    pedido_id = pedido.json()["id"]

    listo = client.patch(
        f"/api/v1/pedidos/{pedido_id}/estado", headers=headers, json={"estado": "LISTO"}
    )
    assert listo.status_code == 200, listo.text
    return pedido_id, cliente_token


def test_agendar_retiro_solo_si_pedido_listo() -> None:
    admin_token = _admin_token()
    headers = {"Authorization": f"Bearer {admin_token}"}

    client.post(
        "/api/v1/clientes/registro",
        json={
            "nombre": "Cliente no listo",
            "email": "retiro.no.listo@example.com",
            "telefono": "+56911114444",
            "password": "Prueba123",
        },
    )
    cliente_token = client.post(
        "/api/v1/clientes/login",
        json={"email": "retiro.no.listo@example.com", "password": "Prueba123"},
    ).json()["access_token"]
    pedido = client.post(
        "/api/v1/pedidos",
        headers=headers,
        json={
            "clienteEmail": "retiro.no.listo@example.com",
            "productoSlug": "medalla-circular-deportiva",
            "productoNombre": "Medalla circular deportiva",
            "cantidad": 1,
        },
    )
    pedido_id = pedido.json()["id"]

    respuesta = client.post(
        f"/api/v1/pedidos/{pedido_id}/agendar-retiro",
        headers={"Authorization": f"Bearer {cliente_token}"},
        json={"fechaRetiro": "2027-01-10", "horaRetiro": "10:00:00"},
    )
    assert respuesta.status_code == 409


def test_agendar_confirmar_y_reagendar_retiro() -> None:
    admin_token = _admin_token()
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    pedido_id, cliente_token = _crear_pedido_listo(admin_headers, "retiro.listo@example.com")
    cliente_headers = {"Authorization": f"Bearer {cliente_token}"}

    agendado = client.post(
        f"/api/v1/pedidos/{pedido_id}/agendar-retiro",
        headers=cliente_headers,
        json={"fechaRetiro": "2027-01-10", "horaRetiro": "10:00:00", "notasCliente": "Voy en la tarde"},
    )
    assert agendado.status_code == 200, agendado.text
    retiro = agendado.json()["retiroAgendado"]
    assert retiro["fechaRetiro"] == "2027-01-10"
    assert retiro["confirmado"] is False

    agenda = client.get("/api/v1/retiros", headers=admin_headers)
    assert agenda.status_code == 200
    fila = next(r for r in agenda.json() if r["pedidoId"] == pedido_id)
    assert fila["pedidoReferencia"]

    confirmado = client.put(
        f"/api/v1/retiros/{fila['id']}", headers=admin_headers, json={"confirmado": True}
    )
    assert confirmado.status_code == 200, confirmado.text
    assert confirmado.json()["confirmado"] is True

    # El cliente reagenda: vuelve a quedar sin confirmar.
    reagendado = client.post(
        f"/api/v1/pedidos/{pedido_id}/agendar-retiro",
        headers=cliente_headers,
        json={"fechaRetiro": "2027-01-11", "horaRetiro": "11:30:00"},
    )
    assert reagendado.status_code == 200, reagendado.text
    retiro2 = reagendado.json()["retiroAgendado"]
    assert retiro2["fechaRetiro"] == "2027-01-11"
    assert retiro2["confirmado"] is False


def test_retiros_requiere_rol_staff() -> None:
    respuesta = client.get("/api/v1/retiros")
    assert respuesta.status_code == 401
