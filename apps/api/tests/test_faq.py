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


def test_faq_publico_devuelve_solo_activos_de_la_semilla() -> None:
    publico = client.get("/api/v1/faq/publico")
    assert publico.status_code == 200
    preguntas = [item["pregunta"] for item in publico.json()]
    assert "¿Cómo pido una cotización?" in preguntas


def test_crear_desactivar_y_listar_publico() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    creada = client.post(
        "/api/v1/faq",
        headers=headers,
        json={"pregunta": "¿Trabajan los fines de semana?", "respuesta": "No, solo de lunes a viernes."},
    )
    assert creada.status_code == 201, creada.text
    assert creada.json()["activo"] is True

    publico_antes = client.get("/api/v1/faq/publico")
    assert publico_antes.status_code == 200
    assert "¿Trabajan los fines de semana?" in [i["pregunta"] for i in publico_antes.json()]

    desactivada = client.patch(
        f"/api/v1/faq/{creada.json()['id']}",
        headers=headers,
        json={"activo": False},
    )
    assert desactivada.status_code == 200, desactivada.text
    assert desactivada.json()["activo"] is False

    publico_despues = client.get("/api/v1/faq/publico")
    assert "¿Trabajan los fines de semana?" not in [i["pregunta"] for i in publico_despues.json()]

    listado_admin = client.get("/api/v1/faq", headers=headers)
    assert listado_admin.status_code == 200
    assert len(listado_admin.json()) >= 7


def test_reordenar_y_eliminar_pregunta() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    a = client.post(
        "/api/v1/faq", headers=headers, json={"pregunta": "Pregunta A", "respuesta": "Respuesta A"}
    ).json()
    b = client.post(
        "/api/v1/faq", headers=headers, json={"pregunta": "Pregunta B", "respuesta": "Respuesta B"}
    ).json()

    reordenado = client.patch(
        "/api/v1/faq/orden",
        headers=headers,
        json={"items": [{"id": a["id"], "orden": 99}, {"id": b["id"], "orden": 1}]},
    )
    assert reordenado.status_code == 200, reordenado.text
    ordenes = {i["id"]: i["orden"] for i in reordenado.json()}
    assert ordenes[a["id"]] == 99
    assert ordenes[b["id"]] == 1

    eliminada = client.delete(f"/api/v1/faq/{a['id']}", headers=headers)
    assert eliminada.status_code == 204

    listado = client.get("/api/v1/faq", headers=headers)
    assert all(i["id"] != a["id"] for i in listado.json())


def test_faq_admin_requiere_rol_valido() -> None:
    sin_token = client.get("/api/v1/faq")
    assert sin_token.status_code in (401, 403)

    sin_token_post = client.post(
        "/api/v1/faq", json={"pregunta": "Intento sin auth", "respuesta": "x"}
    )
    assert sin_token_post.status_code in (401, 403)
