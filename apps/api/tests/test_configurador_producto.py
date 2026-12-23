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


def _crear_producto(headers: dict, peso_base_gramos: int | None) -> str:
    creado = client.post(
        "/api/v1/catalogo",
        headers=headers,
        json={
            "nombre": "Producto configurador",
            "categoriaSlug": "pruebas",
            "precioDesde": 5000,
            "pesoBaseGramos": peso_base_gramos,
        },
    )
    assert creado.status_code == 201, creado.text
    return creado.json()["slug"]


def _crear_color(headers: dict, color: str, material: str = "PLA") -> str:
    creado = client.post(
        "/api/v1/inventario",
        headers=headers,
        json={
            "nombre": f"{material} {color}",
            "color": color,
            "colorHex": "#112233",
            "marca": "Bambu Lab",
            "material": material,
            "cantidadGramos": 500,
            "stockMinimoGramos": 50,
        },
    )
    assert creado.status_code == 201, creado.text
    return creado.json()["id"]


def test_opciones_sin_peso_base_no_trae_colores_sin_stock() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    slug = _crear_producto(headers, peso_base_gramos=None)

    respuesta = client.get(f"/api/v1/catalogo/{slug}/opciones")
    assert respuesta.status_code == 200, respuesta.text
    datos = respuesta.json()
    assert datos["escalasPct"] == [75, 100, 125, 150]
    assert datos["acabados"] == ["Sin acabado", "Lijado", "Pintado"]
    assert datos["pesoBaseGramos"] is None


def test_precio_estimado_sin_peso_base_devuelve_precio_catalogo() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    slug = _crear_producto(headers, peso_base_gramos=None)
    color_id = _crear_color(headers, "Rojo sin peso")

    respuesta = client.post(
        f"/api/v1/catalogo/{slug}/precio-estimado",
        json={"colorFilamentoId": color_id, "escalaPct": 100, "acabado": "Sin acabado"},
    )
    assert respuesta.status_code == 200, respuesta.text
    datos = respuesta.json()
    assert datos["precioEstimado"] == 5000
    assert datos["tiempoEstimadoHoras"] is None


def test_precio_estimado_sube_con_escala_y_acabado() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    slug = _crear_producto(headers, peso_base_gramos=120)
    color_id = _crear_color(headers, "Azul configurador")

    opciones = client.get(f"/api/v1/catalogo/{slug}/opciones")
    assert opciones.status_code == 200
    assert any(c["id"] == color_id for c in opciones.json()["colores"])

    base = client.post(
        f"/api/v1/catalogo/{slug}/precio-estimado",
        json={"colorFilamentoId": color_id, "escalaPct": 100, "acabado": "Sin acabado"},
    )
    assert base.status_code == 200, base.text
    precio_base = base.json()["precioEstimado"]
    assert precio_base > 0
    assert base.json()["tiempoEstimadoHoras"] > 0

    escalado = client.post(
        f"/api/v1/catalogo/{slug}/precio-estimado",
        json={"colorFilamentoId": color_id, "escalaPct": 150, "acabado": "Sin acabado"},
    )
    assert escalado.status_code == 200
    assert escalado.json()["precioEstimado"] > precio_base

    pintado = client.post(
        f"/api/v1/catalogo/{slug}/precio-estimado",
        json={"colorFilamentoId": color_id, "escalaPct": 100, "acabado": "Pintado"},
    )
    assert pintado.status_code == 200
    assert pintado.json()["precioEstimado"] > precio_base


def test_precio_estimado_con_color_inexistente_da_404() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    slug = _crear_producto(headers, peso_base_gramos=100)

    respuesta = client.post(
        f"/api/v1/catalogo/{slug}/precio-estimado",
        json={
            "colorFilamentoId": "00000000-0000-0000-0000-000000000000",
            "escalaPct": 100,
            "acabado": "Sin acabado",
        },
    )
    assert respuesta.status_code == 404
