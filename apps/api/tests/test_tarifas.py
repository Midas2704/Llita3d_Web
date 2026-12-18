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


def _crear_tarifa(headers: dict, categoria: str = "PLA", **extra) -> dict:
    payload = {
        "categoria": categoria,
        "descripcion": "Precio base por gramo de PLA",
        "precioMin": 80,
        "precioMax": 120,
        "cantidadMin": 1,
        "cantidadMax": None,
        "unidad": "gramos",
        "condicion": "",
        "activa": True,
        **extra,
    }
    response = client.post("/api/v1/tarifas", headers=headers, json=payload)
    assert response.status_code == 201, response.text
    return response.json()


def test_requiere_autenticacion_para_listar_admin() -> None:
    response = client.get("/api/v1/tarifas")
    assert response.status_code == 401


def test_crear_listar_y_filtrar_publicas() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    creada = _crear_tarifa(headers, categoria="PETG")
    assert creada["categoria"] == "PETG"
    assert creada["precioMin"] == 80
    assert creada["activa"] is True

    listado_admin = client.get("/api/v1/tarifas", headers=headers)
    assert listado_admin.status_code == 200
    assert any(t["id"] == creada["id"] for t in listado_admin.json())

    publicas = client.get("/api/v1/tarifas/publicas")
    assert publicas.status_code == 200
    assert any(t["id"] == creada["id"] for t in publicas.json())

    filtradas = client.get("/api/v1/tarifas/publicas", params={"categoria": "otra-categoria-inexistente"})
    assert filtradas.status_code == 200
    assert all(t["categoria"] == "otra-categoria-inexistente" for t in filtradas.json())


def test_rechaza_precio_max_menor_que_min() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    response = client.post(
        "/api/v1/tarifas",
        headers=headers,
        json={
            "categoria": "TPU",
            "precioMin": 200,
            "precioMax": 100,
            "unidad": "gramos",
        },
    )
    assert response.status_code == 422


def test_actualizar_desactivar_y_no_mostrar_en_publico() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    creada = _crear_tarifa(headers, categoria="Miniatura")

    actualizada = client.put(
        f"/api/v1/tarifas/{creada['id']}",
        headers=headers,
        json={"activa": False, "condicion": "pedido express +50%"},
    )
    assert actualizada.status_code == 200
    assert actualizada.json()["activa"] is False
    assert actualizada.json()["condicion"] == "pedido express +50%"

    publicas = client.get("/api/v1/tarifas/publicas")
    assert all(t["id"] != creada["id"] for t in publicas.json())


def test_reordenar() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    primera = _crear_tarifa(headers, categoria="Funcional")
    segunda = _crear_tarifa(headers, categoria="Decorativo")

    respuesta = client.patch(
        "/api/v1/tarifas/orden",
        headers=headers,
        json={"items": [{"id": primera["id"], "orden": 99}, {"id": segunda["id"], "orden": 1}]},
    )
    assert respuesta.status_code == 200
    body = respuesta.json()
    posiciones = {t["id"]: i for i, t in enumerate(body)}
    assert posiciones[segunda["id"]] < posiciones[primera["id"]]


def test_eliminar() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    creada = _crear_tarifa(headers, categoria="A borrar")

    eliminada = client.delete(f"/api/v1/tarifas/{creada['id']}", headers=headers)
    assert eliminada.status_code == 204

    publicas = client.get("/api/v1/tarifas/publicas")
    assert all(t["id"] != creada["id"] for t in publicas.json())
