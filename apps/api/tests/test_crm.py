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
    response = client.post(
        "/api/v1/clientes/registro",
        json={"nombre": "Cliente CRM", "email": email, "telefono": "+56911112222", "password": "Prueba123"},
    )
    assert response.status_code == 201, response.text
    return response.json()["cliente"]["id"]


def test_requiere_autenticacion_oportunidades() -> None:
    assert client.get("/api/v1/crm/oportunidades").status_code == 401


def test_crear_y_mover_etapa_oportunidad() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    creada = client.post(
        "/api/v1/crm/oportunidades",
        headers=headers,
        json={
            "titulo": "Medallas para torneo",
            "clienteNombre": "Ana Pérez",
            "clienteEmail": "ana@example.com",
            "clienteTelefono": "+56922223333",
        },
    )
    assert creada.status_code == 201, creada.text
    oportunidad = creada.json()
    assert oportunidad["etapa"] == "NUEVO"
    assert len(oportunidad["historial"]) == 1

    movida = client.patch(
        f"/api/v1/crm/oportunidades/{oportunidad['id']}",
        headers=headers,
        json={"etapa": "CONTACTADO", "nota": "Primer contacto por WhatsApp."},
    )
    assert movida.status_code == 200, movida.text
    assert movida.json()["etapa"] == "CONTACTADO"
    assert len(movida.json()["historial"]) == 2

    listado = client.get(
        "/api/v1/crm/oportunidades", headers=headers, params={"cliente_email": "ana@example.com"}
    )
    assert listado.status_code == 200
    assert len(listado.json()) == 1


def test_crear_y_listar_notas_internas() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    cliente_id = _registrar_cliente("nota.cliente@example.com")

    creada = client.post(
        "/api/v1/crm/notas",
        headers=headers,
        json={"clienteId": cliente_id, "autor": "Equipo Comercial", "texto": "Prefiere WhatsApp."},
    )
    assert creada.status_code == 201, creada.text

    listado = client.get("/api/v1/crm/notas", headers=headers, params={"cliente_id": cliente_id})
    assert listado.status_code == 200
    assert len(listado.json()) == 1
    assert listado.json()[0]["texto"] == "Prefiere WhatsApp."
