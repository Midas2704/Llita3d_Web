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


def test_crear_activar_y_listar_publico() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    inactivo = client.post(
        "/api/v1/marketing/banner",
        headers=headers,
        json={"texto": "Inauguración: llévate un 15% de descuento", "icono": "🎉"},
    )
    assert inactivo.status_code == 201, inactivo.text
    assert inactivo.json()["activo"] is False

    activo = client.post(
        "/api/v1/marketing/banner",
        headers=headers,
        json={"texto": "Envío gratis sobre $30.000", "icono": "🚚"},
    )
    assert activo.status_code == 201, activo.text

    publico_antes = client.get("/api/v1/marketing/banner/publico")
    assert publico_antes.status_code == 200
    assert publico_antes.json() == []

    actualizado = client.patch(
        f"/api/v1/marketing/banner/{activo.json()['id']}",
        headers=headers,
        json={"activo": True},
    )
    assert actualizado.status_code == 200, actualizado.text
    assert actualizado.json()["activo"] is True

    publico_despues = client.get("/api/v1/marketing/banner/publico")
    assert publico_despues.status_code == 200
    textos = [m["texto"] for m in publico_despues.json()]
    assert "Envío gratis sobre $30.000" in textos
    assert "Inauguración: llévate un 15% de descuento" not in textos

    listado_admin = client.get("/api/v1/marketing/banner", headers=headers)
    assert listado_admin.status_code == 200
    assert len(listado_admin.json()) >= 2


def test_reordenar_y_eliminar_mensaje() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    a = client.post(
        "/api/v1/marketing/banner", headers=headers, json={"texto": "Mensaje A"}
    ).json()
    b = client.post(
        "/api/v1/marketing/banner", headers=headers, json={"texto": "Mensaje B"}
    ).json()

    reordenado = client.patch(
        "/api/v1/marketing/banner/orden",
        headers=headers,
        json={"items": [{"id": a["id"], "orden": 99}, {"id": b["id"], "orden": 1}]},
    )
    assert reordenado.status_code == 200, reordenado.text
    ordenes = {m["id"]: m["orden"] for m in reordenado.json()}
    assert ordenes[a["id"]] == 99
    assert ordenes[b["id"]] == 1

    eliminado = client.delete(f"/api/v1/marketing/banner/{a['id']}", headers=headers)
    assert eliminado.status_code == 204

    listado = client.get("/api/v1/marketing/banner", headers=headers)
    assert all(m["id"] != a["id"] for m in listado.json())


def test_banner_requiere_rol_valido() -> None:
    sin_token = client.get("/api/v1/marketing/banner")
    assert sin_token.status_code in (401, 403)

    sin_token_post = client.post("/api/v1/marketing/banner", json={"texto": "Intento sin auth"})
    assert sin_token_post.status_code in (401, 403)
