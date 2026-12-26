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


def _crear_pedido(headers: dict, email: str) -> dict:
    cliente = client.post(
        "/api/v1/clientes/registro",
        json={
            "nombre": "Cliente etiquetas",
            "email": email,
            "telefono": "+56911112222",
            "password": "Prueba123",
        },
    )
    assert cliente.status_code == 201, cliente.text
    creado = client.post(
        "/api/v1/pedidos",
        json={
            "clienteEmail": email,
            "productoSlug": "llavero-nfc-digital",
            "productoNombre": "Llavero NFC digital",
            "cantidad": 1,
        },
        headers=headers,
    )
    assert creado.status_code == 201, creado.text
    return creado.json()


def test_actualizar_etiquetas_pedido() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    pedido = _crear_pedido(headers, "etiquetas1@example.com")

    respuesta = client.put(
        f"/api/v1/pedidos/{pedido['id']}/etiquetas",
        json={"etiquetas": ["Club Running Las Condes", "club running las condes", "  ", "Evento 2026"]},
        headers=headers,
    )
    assert respuesta.status_code == 200, respuesta.text
    # Se descartan vacíos y duplicados (sin distinguir mayúsculas/minúsculas).
    assert respuesta.json()["etiquetas"] == ["Club Running Las Condes", "Evento 2026"]

    obtenido = client.get(f"/api/v1/pedidos/{pedido['id']}", headers=headers)
    assert obtenido.status_code == 200
    assert obtenido.json()["etiquetas"] == ["Club Running Las Condes", "Evento 2026"]


def test_filtrar_pedidos_por_etiqueta() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    pedido_con = _crear_pedido(headers, "etiquetas2@example.com")
    pedido_sin = _crear_pedido(headers, "etiquetas3@example.com")

    client.put(
        f"/api/v1/pedidos/{pedido_con['id']}/etiquetas",
        json={"etiquetas": ["Campaña Navidad"]},
        headers=headers,
    )

    filtrado = client.get("/api/v1/pedidos", params={"etiqueta": "Campaña Navidad"}, headers=headers)
    assert filtrado.status_code == 200
    ids = [p["id"] for p in filtrado.json()]
    assert pedido_con["id"] in ids
    assert pedido_sin["id"] not in ids


def test_etiquetas_pedido_requiere_rol_permitido() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    pedido = _crear_pedido(headers, "etiquetas4@example.com")

    sin_token = client.put(f"/api/v1/pedidos/{pedido['id']}/etiquetas", json={"etiquetas": ["X"]})
    assert sin_token.status_code == 401
