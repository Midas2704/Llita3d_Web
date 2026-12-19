import io
import os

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


def test_lectura_publica_no_requiere_autenticacion() -> None:
    response = client.get("/api/v1/configuracion-marca")
    assert response.status_code == 200
    cuerpo = response.json()
    assert cuerpo["nombreNegocio"] == "Llita.3D"
    assert cuerpo["colorPrimario"].startswith("#")


def test_escritura_requiere_autenticacion() -> None:
    response = client.put("/api/v1/configuracion-marca", json={"slogan": "x"})
    assert response.status_code == 401


def test_actualizar_campos_de_texto_y_colores() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}

    actualizado = client.put(
        "/api/v1/configuracion-marca",
        headers=headers,
        json={
            "nombreNegocio": "Llita 3D Studio",
            "slogan": "Imprimimos tus ideas",
            "whatsapp": "56911112222",
            "colorPrimario": "#FF0000",
            "colorAcento": "#00FF00",
            "redesSociales": {"instagram": "https://instagram.com/llita3d"},
        },
    )
    assert actualizado.status_code == 200, actualizado.text
    cuerpo = actualizado.json()
    assert cuerpo["nombreNegocio"] == "Llita 3D Studio"
    assert cuerpo["colorPrimario"] == "#FF0000"
    assert cuerpo["redesSociales"]["instagram"] == "https://instagram.com/llita3d"

    de_nuevo = client.get("/api/v1/configuracion-marca")
    assert de_nuevo.json()["whatsapp"] == "56911112222"

    # Vuelve a los valores por defecto para no afectar otros tests.
    client.put(
        "/api/v1/configuracion-marca",
        headers=headers,
        json={
            "nombreNegocio": "Llita.3D",
            "slogan": (
                "Medallas, trofeos, llaveros, pins y merchandising corporativo, impresos en 3D "
                "y personalizados a tu medida."
            ),
            "whatsapp": "56948752240",
            "colorPrimario": "#2F8AF9",
            "colorAcento": "#3EBAF4",
            "redesSociales": {},
        },
    )


def test_rechaza_color_hex_invalido() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    response = client.put("/api/v1/configuracion-marca", headers=headers, json={"colorPrimario": "azul"})
    assert response.status_code == 422


def test_subir_logo() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    archivo = io.BytesIO(IMAGEN_JPEG_1X1)
    response = client.put(
        "/api/v1/configuracion-marca/logo",
        headers=headers,
        files={"imagen": ("logo.jpg", archivo, "image/jpeg")},
    )
    assert response.status_code == 200, response.text
    assert response.json()["urlLogo"].startswith("/uploads/marca/")


def test_imagen_de_marca_desconocida_da_404() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    archivo = io.BytesIO(IMAGEN_JPEG_1X1)
    response = client.put(
        "/api/v1/configuracion-marca/banner",
        headers=headers,
        files={"imagen": ("x.jpg", archivo, "image/jpeg")},
    )
    assert response.status_code == 404


def test_agregar_y_reordenar_imagenes_hero() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    archivo = io.BytesIO(IMAGEN_JPEG_1X1)

    subida = client.post(
        "/api/v1/configuracion-marca/hero",
        headers=headers,
        files={"imagen": ("hero1.jpg", archivo, "image/jpeg")},
    )
    assert subida.status_code == 200, subida.text
    imagenes = subida.json()["imagenesHero"]
    assert len(imagenes) == 1
    assert imagenes[0].startswith("/uploads/marca/")

    reordenado = client.put(
        "/api/v1/configuracion-marca/hero",
        headers=headers,
        json={"imagenesHero": []},
    )
    assert reordenado.status_code == 200, reordenado.text
    assert reordenado.json()["imagenesHero"] == []


def test_imagenes_hero_requiere_autenticacion() -> None:
    response = client.put("/api/v1/configuracion-marca/hero", json={"imagenesHero": []})
    assert response.status_code == 401
