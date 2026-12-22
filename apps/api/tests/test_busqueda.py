import io
import os
import uuid

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

IMAGEN_JPEG_1X1 = bytes.fromhex("ffd8ffe000104a46494600010100000100010000ffd9").ljust(64, b"\x00")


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


def test_sin_termino_no_devuelve_resultados() -> None:
    response = client.get("/api/v1/buscar", params={"q": ""})
    assert response.status_code == 200
    body = response.json()
    assert body["secciones"] == []
    assert body["total"] == 0


def test_busca_en_catalogo_por_nombre_y_descripcion() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    termino = f"Llavero Único {uuid.uuid4().hex[:6]}"
    creado = client.post(
        "/api/v1/catalogo",
        headers=headers,
        json={"nombre": termino, "categoriaSlug": "pruebas", "precioDesde": 5000},
    )
    assert creado.status_code == 201, creado.text

    response = client.get("/api/v1/buscar", params={"q": termino[:10]})
    assert response.status_code == 200
    body = response.json()
    seccion = next(s for s in body["secciones"] if s["seccion"] == "catalogo")
    assert any(item["titulo"] == termino for item in seccion["items"])
    assert seccion["items"][0]["url"].startswith("/catalogo/")


def test_producto_oculto_no_aparece_en_la_busqueda() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    termino = f"Producto Oculto {uuid.uuid4().hex[:6]}"
    creado = client.post(
        "/api/v1/catalogo",
        headers=headers,
        json={"nombre": termino, "categoriaSlug": "pruebas", "precioDesde": 5000, "visible": False},
    )
    assert creado.status_code == 201, creado.text

    response = client.get("/api/v1/buscar", params={"q": termino[:10]})
    assert response.status_code == 200
    body = response.json()
    assert body["secciones"] == []


def test_busca_en_tienda() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    termino = f"Figura Tienda {uuid.uuid4().hex[:6]}"
    creado = client.post(
        "/api/v1/tienda",
        headers=headers,
        json={
            "nombre": termino,
            "descripcion": "Pieza lista para enviar",
            "categoriaSlug": "pruebas",
            "precio": 7000,
            "estado": "DISPONIBLE",
            "stock": 3,
            "visible": True,
        },
    )
    assert creado.status_code == 201, creado.text

    response = client.get("/api/v1/buscar", params={"q": termino[:10]})
    assert response.status_code == 200
    body = response.json()
    seccion = next(s for s in body["secciones"] if s["seccion"] == "tienda")
    assert any(item["titulo"] == termino for item in seccion["items"])


def test_busca_en_portafolio_por_titulo_descripcion_y_categoria() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    termino = f"Trabajo Portafolio {uuid.uuid4().hex[:6]}"
    archivo = io.BytesIO(IMAGEN_JPEG_1X1)
    creado = client.post(
        "/api/v1/portafolio",
        headers=headers,
        data={"titulo": termino, "descripcion": "", "categoria": "pruebas", "visible": "true"},
        files={"imagen": ("foto.jpg", archivo, "image/jpeg")},
    )
    assert creado.status_code == 201, creado.text

    response = client.get("/api/v1/buscar", params={"q": termino[:10]})
    assert response.status_code == 200
    body = response.json()
    seccion = next(s for s in body["secciones"] if s["seccion"] == "portafolio")
    assert any(item["titulo"] == termino for item in seccion["items"])


def test_maximo_tres_resultados_por_seccion() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    base = f"TopeBusqueda{uuid.uuid4().hex[:6]}"
    for i in range(4):
        respuesta = client.post(
            "/api/v1/catalogo",
            headers=headers,
            json={"nombre": f"{base} {i}", "categoriaSlug": "pruebas", "precioDesde": 1000},
        )
        assert respuesta.status_code == 201, respuesta.text

    response = client.get("/api/v1/buscar", params={"q": base})
    assert response.status_code == 200
    body = response.json()
    seccion = next(s for s in body["secciones"] if s["seccion"] == "catalogo")
    assert len(seccion["items"]) == 3


def test_sin_resultados_devuelve_secciones_vacias() -> None:
    response = client.get("/api/v1/buscar", params={"q": f"nada-existe-{uuid.uuid4().hex}"})
    assert response.status_code == 200
    body = response.json()
    assert body["secciones"] == []
    assert body["total"] == 0
