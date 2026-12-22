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


def test_articulos_sembrados_visibles_en_publico() -> None:
    respuesta = client.get("/api/v1/blog/publico")
    assert respuesta.status_code == 200
    slugs = [a["slug"] for a in respuesta.json()]
    assert "pla-vs-petg-cual-elegir" in slugs
    assert len(slugs) >= 3


def test_obtener_articulo_publico_por_slug() -> None:
    respuesta = client.get("/api/v1/blog/publico/pla-vs-petg-cual-elegir")
    assert respuesta.status_code == 200
    articulo = respuesta.json()
    assert "PLA" in articulo["contenido"]


def test_articulo_publico_inexistente_da_404() -> None:
    respuesta = client.get("/api/v1/blog/publico/no-existe")
    assert respuesta.status_code == 404


def test_crud_articulo_como_admin() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}

    creado = client.post(
        "/api/v1/blog",
        json={
            "titulo": "Artículo de prueba",
            "slug": "articulo-de-prueba",
            "resumen": "Resumen de prueba.",
            "contenido": "## Hola\n\nContenido de prueba.",
            "imagenDestacada": "",
            "publicado": False,
        },
        headers=headers,
    )
    assert creado.status_code == 201, creado.text
    articulo = creado.json()
    assert articulo["publicado"] is False

    # No publicado todavía: no aparece en el endpoint público.
    no_publico = client.get("/api/v1/blog/publico/articulo-de-prueba")
    assert no_publico.status_code == 404

    actualizado = client.put(
        f"/api/v1/blog/{articulo['id']}",
        json={
            "titulo": "Artículo de prueba",
            "slug": "articulo-de-prueba",
            "resumen": "Resumen de prueba.",
            "contenido": "## Hola\n\nContenido de prueba.",
            "imagenDestacada": "",
            "publicado": True,
        },
        headers=headers,
    )
    assert actualizado.status_code == 200
    assert actualizado.json()["publicado"] is True

    ahora_publico = client.get("/api/v1/blog/publico/articulo-de-prueba")
    assert ahora_publico.status_code == 200

    eliminado = client.delete(f"/api/v1/blog/{articulo['id']}", headers=headers)
    assert eliminado.status_code == 204


def test_slug_duplicado_da_409() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    respuesta = client.post(
        "/api/v1/blog",
        json={
            "titulo": "Duplicado",
            "slug": "pla-vs-petg-cual-elegir",
            "resumen": "",
            "contenido": "",
            "imagenDestacada": "",
            "publicado": False,
        },
        headers=headers,
    )
    assert respuesta.status_code == 409
