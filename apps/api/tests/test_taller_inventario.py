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


def test_colores_disponibles_es_publico_y_sin_stock_vacio() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    client.post(
        "/api/v1/inventario",
        headers=headers,
        json={
            "nombre": "PETG Azul",
            "color": "Azul Llita",
            "colorHex": "#1D4ED8",
            "marca": "Bambu Lab",
            "material": "PETG",
            "cantidadGramos": 500,
            "stockMinimoGramos": 100,
        },
    )
    sin_stock = client.post(
        "/api/v1/inventario",
        headers=headers,
        json={
            "nombre": "PLA Verde agotado",
            "color": "Verde",
            "colorHex": "#16A34A",
            "marca": "Bambu Lab",
            "material": "PLA",
            "cantidadGramos": 50,
            "stockMinimoGramos": 10,
        },
    )
    client.patch(
        f"/api/v1/inventario/{sin_stock.json()['id']}/ajustar-stock",
        headers=headers,
        json={"deltaGramos": -50},
    )

    sin_token = client.get("/api/v1/inventario/colores-disponibles")
    assert sin_token.status_code == 200, sin_token.text
    colores = sin_token.json()
    assert any(c["colorHex"].upper() == "#1D4ED8" and c["material"] == "PETG" for c in colores)
    assert not any(c["colorHex"].upper() == "#16A34A" for c in colores)

    filtrado = client.get("/api/v1/inventario/colores-disponibles", params={"material": "PETG"})
    assert filtrado.status_code == 200, filtrado.text
    assert all(c["material"] == "PETG" for c in filtrado.json())
