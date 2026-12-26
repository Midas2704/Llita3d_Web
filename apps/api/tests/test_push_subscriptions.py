from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def _registrar_cliente(email: str) -> str:
    response = client.post(
        "/api/v1/clientes/registro",
        json={
            "nombre": "Cliente push",
            "email": email,
            "telefono": "+56911112222",
            "password": "Prueba123",
        },
    )
    assert response.status_code == 201, response.text
    return response.json()["access_token"]


def test_guardar_y_desactivar_push_subscription() -> None:
    token = _registrar_cliente("push.cliente@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    guardar = client.post(
        "/api/v1/clientes/push-subscription",
        headers=headers,
        json={
            "endpoint": "https://push.example.com/suscripcion-1",
            "keys": {"p256dh": "clave-p256dh", "auth": "clave-auth"},
        },
    )
    assert guardar.status_code == 204, guardar.text

    # Re-suscribir el mismo endpoint (p. ej. el cliente volvió a activar las
    # notificaciones) actualiza en vez de duplicar.
    reactivar = client.post(
        "/api/v1/clientes/push-subscription",
        headers=headers,
        json={
            "endpoint": "https://push.example.com/suscripcion-1",
            "keys": {"p256dh": "clave-p256dh-nueva", "auth": "clave-auth-nueva"},
        },
    )
    assert reactivar.status_code == 204, reactivar.text

    eliminar = client.request(
        "DELETE",
        "/api/v1/clientes/push-subscription",
        headers=headers,
        json={"endpoint": "https://push.example.com/suscripcion-1"},
    )
    assert eliminar.status_code == 204, eliminar.text


def test_push_subscription_requiere_autenticacion() -> None:
    sin_auth = client.post(
        "/api/v1/clientes/push-subscription",
        json={
            "endpoint": "https://push.example.com/suscripcion-anonima",
            "keys": {"p256dh": "a", "auth": "b"},
        },
    )
    assert sin_auth.status_code == 401
