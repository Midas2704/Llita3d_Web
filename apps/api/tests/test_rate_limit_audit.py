import os

from fastapi.testclient import TestClient

from app.core.rate_limit import login_limiter
from app.main import app

client = TestClient(app)

_ADMIN_PASSWORD = os.environ.get("SEED_ADMIN_PASSWORD", "change_me_on_first_login")


def setup_function() -> None:
    login_limiter.reset()


def teardown_function() -> None:
    login_limiter.reset()


def _admin_token() -> str:
    response = client.post(
        "/api/v1/auth/login", json={"email": "admin@llita3d.cl", "password": _ADMIN_PASSWORD}
    )
    assert response.status_code == 200, response.text
    return response.json()["access_token"]


def test_login_fallido_se_bloquea_tras_cinco_intentos() -> None:
    for _ in range(5):
        respuesta = client.post(
            "/api/v1/auth/login", json={"email": "admin@llita3d.cl", "password": "incorrecta"}
        )
        assert respuesta.status_code == 401

    bloqueado = client.post(
        "/api/v1/auth/login", json={"email": "admin@llita3d.cl", "password": "incorrecta"}
    )
    assert bloqueado.status_code == 429

    # incluso con la contraseña correcta, sigue bloqueado hasta que pase la ventana
    con_clave_correcta = client.post(
        "/api/v1/auth/login", json={"email": "admin@llita3d.cl", "password": _ADMIN_PASSWORD}
    )
    assert con_clave_correcta.status_code == 429


def test_login_exitoso_resetea_el_contador() -> None:
    for _ in range(3):
        respuesta = client.post(
            "/api/v1/auth/login", json={"email": "admin@llita3d.cl", "password": "incorrecta"}
        )
        assert respuesta.status_code == 401

    exitoso = client.post(
        "/api/v1/auth/login", json={"email": "admin@llita3d.cl", "password": _ADMIN_PASSWORD}
    )
    assert exitoso.status_code == 200

    # el contador se reinició: 3 fallos más no deberían bloquear
    for _ in range(3):
        respuesta = client.post(
            "/api/v1/auth/login", json={"email": "admin@llita3d.cl", "password": "incorrecta"}
        )
        assert respuesta.status_code == 401


def test_login_exitoso_y_logout_quedan_en_el_audit_log() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    logout = client.post("/api/v1/auth/logout", headers=headers)
    assert logout.status_code == 204

    auditoria = client.get("/api/v1/admin/audit-log", headers=headers)
    assert auditoria.status_code == 200
    body = auditoria.json()
    acciones = [item["accion"] for item in body["items"]]
    assert "LOGIN" in acciones
    assert "LOGOUT" in acciones


def test_audit_log_requiere_superadmin() -> None:
    registro = client.post(
        "/api/v1/clientes/registro",
        json={
            "nombre": "Cliente audit",
            "email": "audit.cliente@example.com",
            "telefono": "+56911112222",
            "password": "Prueba123",
        },
    )
    assert registro.status_code == 201
    cliente_token = registro.json()["access_token"]

    respuesta = client.get(
        "/api/v1/admin/audit-log", headers={"Authorization": f"Bearer {cliente_token}"}
    )
    assert respuesta.status_code == 401


def test_cambio_de_estado_de_pedido_queda_en_el_audit_log() -> None:
    admin_token = _admin_token()
    headers = {"Authorization": f"Bearer {admin_token}"}

    email = "pedido.audit@example.com"
    registro = client.post(
        "/api/v1/clientes/registro",
        json={"nombre": "Cliente", "email": email, "telefono": "+56911112222", "password": "Prueba123"},
    )
    assert registro.status_code == 201

    creado = client.post(
        "/api/v1/pedidos",
        json={"clienteEmail": email, "productoSlug": "x", "productoNombre": "X", "cantidad": 1},
        headers=headers,
    )
    assert creado.status_code == 201, creado.text
    pedido_id = creado.json()["id"]

    actualizado = client.patch(
        f"/api/v1/pedidos/{pedido_id}/estado",
        json={"estado": "EN_COTIZACION"},
        headers=headers,
    )
    assert actualizado.status_code == 200, actualizado.text

    auditoria = client.get("/api/v1/admin/audit-log", headers=headers)
    assert auditoria.status_code == 200
    acciones = [item["accion"] for item in auditoria.json()["items"]]
    assert "PEDIDO_ESTADO_CAMBIADO" in acciones
