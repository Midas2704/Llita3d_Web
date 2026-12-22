import os
from urllib.parse import quote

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


def test_crear_y_actualizar_orden_taller() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    creada = client.post(
        "/api/v1/taller",
        headers=headers,
        json={"productoNombre": "Medalla de prueba", "cantidad": 10, "tiempoEstimadoHoras": 4},
    )
    assert creada.status_code == 201, creada.text
    orden = creada.json()
    assert orden["estado"] == "EN_COLA"
    assert len(orden["historial"]) == 1

    actualizada = client.patch(
        f"/api/v1/taller/{orden['id']}",
        headers=headers,
        json={"estado": "IMPRIMIENDO", "impresora": "Bambu Lab A1 · #1", "nota": "Asignada."},
    )
    assert actualizada.status_code == 200, actualizada.text
    assert actualizada.json()["estado"] == "IMPRIMIENDO"
    assert actualizada.json()["horaInicioImpresion"] is not None
    assert len(actualizada.json()["historial"]) == 2


def test_cola_por_impresora_y_reordenar() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    impresora = "Bambu Lab A1 · #2"

    ids = []
    for nombre in ("Pieza A", "Pieza B"):
        creada = client.post(
            "/api/v1/taller", headers=headers, json={"productoNombre": nombre, "cantidad": 1}
        )
        orden_id = creada.json()["id"]
        client.patch(f"/api/v1/taller/{orden_id}", headers=headers, json={"impresora": impresora})
        ids.append(orden_id)

    cola = client.get(f"/api/v1/taller/cola/{quote(impresora, safe='')}", headers=headers)
    assert cola.status_code == 200
    assert len(cola.json()) == 2

    movida = client.patch(
        f"/api/v1/taller/cola/{quote(impresora, safe='')}/{ids[1]}",
        headers=headers,
        json={"direccion": "arriba"},
    )
    assert movida.status_code == 200, movida.text
    assert movida.json()[0]["id"] == ids[1]


def test_inventario_crear_y_ajustar_stock() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    creado = client.post(
        "/api/v1/inventario",
        headers=headers,
        json={
            "nombre": "PLA Rojo",
            "color": "Rojo",
            "colorHex": "#FF0000",
            "marca": "Bambu Lab",
            "material": "PLA",
            "cantidadGramos": 1000,
            "stockMinimoGramos": 200,
        },
    )
    assert creado.status_code == 201, creado.text
    item_id = creado.json()["id"]

    ajustado = client.patch(
        f"/api/v1/inventario/{item_id}/ajustar-stock", headers=headers, json={"deltaGramos": -900}
    )
    assert ajustado.status_code == 200, ajustado.text
    assert ajustado.json()["cantidadGramos"] == 100

    listado = client.get("/api/v1/inventario", headers=headers)
    assert any(i["id"] == item_id for i in listado.json())


def test_colores_publicos_sin_auth_y_sin_datos_internos() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    creado = client.post(
        "/api/v1/inventario",
        headers=headers,
        json={
            "nombre": "PETG Azul",
            "color": "Azul",
            "colorHex": "#0000FF",
            "marca": "Bambu Lab",
            "material": "PETG",
            "cantidadGramos": 500,
            "stockMinimoGramos": 100,
        },
    )
    assert creado.status_code == 201, creado.text
    item_id = creado.json()["id"]

    publico = client.get("/api/v1/inventario/colores-publicos")
    assert publico.status_code == 200, publico.text
    item_publico = next(i for i in publico.json() if i["id"] == item_id)
    assert item_publico["color"] == "Azul"
    assert item_publico["colorHex"] == "#0000FF"
    assert item_publico["marca"] == "Bambu Lab"
    assert item_publico["material"] == "PETG"
    assert item_publico["disponible"] is True
    assert "cantidadGramos" not in item_publico
    assert "stockMinimoGramos" not in item_publico

    agotado = client.patch(
        f"/api/v1/inventario/{item_id}/ajustar-stock", headers=headers, json={"deltaGramos": -500}
    )
    assert agotado.status_code == 200, agotado.text

    publico_tras_agotar = client.get("/api/v1/inventario/colores-publicos")
    item_agotado = next(i for i in publico_tras_agotar.json() if i["id"] == item_id)
    assert item_agotado["disponible"] is False
