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


def test_listado_publico_solo_muestra_activas() -> None:
    response = client.get("/api/v1/catalogo/categorias")
    assert response.status_code == 200
    categorias = response.json()
    assert all(c["activa"] for c in categorias)
    assert any(c["slug"] == "medallas" for c in categorias)


def test_requiere_rol_para_listado_admin() -> None:
    response = client.get("/api/v1/catalogo/categorias/admin")
    assert response.status_code == 401


def test_crear_genera_slug_y_aparece_en_publico() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    creada = client.post(
        "/api/v1/catalogo/categorias",
        headers=headers,
        json={"nombre": "Pokémon", "descripcion": "Figuras de Pokémon a pedido."},
    )
    assert creada.status_code == 201, creada.text
    datos = creada.json()
    assert datos["slug"] == "pokemon"
    assert datos["activa"] is True

    publicas = client.get("/api/v1/catalogo/categorias")
    assert any(c["slug"] == "pokemon" for c in publicas.json())


def test_actualizar_desactivar_la_oculta_del_publico() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    creada = client.post(
        "/api/v1/catalogo/categorias", headers=headers, json={"nombre": "Temporal"}
    ).json()

    actualizada = client.put(
        f"/api/v1/catalogo/categorias/{creada['slug']}",
        headers=headers,
        json={"activa": False},
    )
    assert actualizada.status_code == 200
    assert actualizada.json()["activa"] is False

    publicas = client.get("/api/v1/catalogo/categorias")
    assert all(c["slug"] != creada["slug"] for c in publicas.json())

    admin_listado = client.get("/api/v1/catalogo/categorias/admin", headers=headers)
    assert any(c["slug"] == creada["slug"] for c in admin_listado.json())


def test_reordenar() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    primera = client.post("/api/v1/catalogo/categorias", headers=headers, json={"nombre": "Orden A"}).json()
    segunda = client.post("/api/v1/catalogo/categorias", headers=headers, json={"nombre": "Orden B"}).json()

    respuesta = client.patch(
        "/api/v1/catalogo/categorias/orden",
        headers=headers,
        json={"items": [{"slug": primera["slug"], "orden": 99}, {"slug": segunda["slug"], "orden": 1}]},
    )
    assert respuesta.status_code == 200
    posiciones = {c["slug"]: i for i, c in enumerate(respuesta.json())}
    assert posiciones[segunda["slug"]] < posiciones[primera["slug"]]


def test_no_elimina_categoria_con_productos() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    respuesta = client.delete("/api/v1/catalogo/categorias/medallas", headers=headers)
    assert respuesta.status_code == 409


def test_elimina_categoria_sin_productos() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    creada = client.post("/api/v1/catalogo/categorias", headers=headers, json={"nombre": "A borrar"}).json()

    respuesta = client.delete(f"/api/v1/catalogo/categorias/{creada['slug']}", headers=headers)
    assert respuesta.status_code == 204
