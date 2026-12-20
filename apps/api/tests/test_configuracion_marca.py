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


IMAGEN_GIF_1X1 = bytes.fromhex(
    "47494638396101000100800000ffffff00000021f90401000001002c00000000"
    "01000100004002024401003b"
)


def test_subir_imagen_hero_queda_en_el_historial_de_medios() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    archivo = io.BytesIO(IMAGEN_JPEG_1X1)

    subida = client.post(
        "/api/v1/configuracion-marca/hero/subir",
        headers=headers,
        files={"imagen": ("hero1.jpg", archivo, "image/jpeg")},
    )
    assert subida.status_code == 200, subida.text
    cuerpo = subida.json()
    assert cuerpo["url"].startswith("/uploads/marca/")
    assert cuerpo["esAnimado"] is False

    medios = client.get("/api/v1/configuracion-marca/hero/medios", headers=headers)
    assert medios.status_code == 200, medios.text
    assert any(m["id"] == cuerpo["id"] for m in medios.json())


def test_subir_gif_para_hero_conserva_formato_y_se_marca_animado() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    archivo = io.BytesIO(IMAGEN_GIF_1X1)

    subida = client.post(
        "/api/v1/configuracion-marca/hero/subir",
        headers=headers,
        files={"imagen": ("hero.gif", archivo, "image/gif")},
    )
    assert subida.status_code == 200, subida.text
    cuerpo = subida.json()
    assert cuerpo["url"].endswith(".gif")
    assert cuerpo["esAnimado"] is True


def test_gif_no_se_acepta_en_logo_solo_en_hero() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    archivo = io.BytesIO(IMAGEN_GIF_1X1)
    response = client.put(
        "/api/v1/configuracion-marca/logo",
        headers=headers,
        files={"imagen": ("logo.gif", archivo, "image/gif")},
    )
    assert response.status_code == 400


def test_seleccionar_y_quitar_imagen_de_portada() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}

    seleccionada = client.put(
        "/api/v1/configuracion-marca/hero",
        headers=headers,
        json={
            "variante": "desktop",
            "url": "/uploads/marca/ejemplo.jpg",
            "alt": "Medalla deportiva en PLA azul",
        },
    )
    assert seleccionada.status_code == 200, seleccionada.text
    cuerpo = seleccionada.json()
    assert cuerpo["heroImagenUrl"] == "/uploads/marca/ejemplo.jpg"
    assert cuerpo["heroImagenAlt"] == "Medalla deportiva en PLA azul"

    quitada = client.put(
        "/api/v1/configuracion-marca/hero",
        headers=headers,
        json={"variante": "desktop", "url": None},
    )
    assert quitada.status_code == 200, quitada.text
    cuerpo = quitada.json()
    assert cuerpo["heroImagenUrl"] is None
    assert cuerpo["heroImagenAlt"] is None


def test_imagen_de_portada_movil_es_independiente_de_la_de_escritorio() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}

    client.put(
        "/api/v1/configuracion-marca/hero",
        headers=headers,
        json={"variante": "desktop", "url": "/uploads/marca/desktop.jpg", "alt": "Foto escritorio"},
    )
    movil = client.put(
        "/api/v1/configuracion-marca/hero",
        headers=headers,
        json={"variante": "mobile", "url": "/uploads/marca/mobile.jpg", "alt": "Foto móvil"},
    )
    assert movil.status_code == 200, movil.text
    cuerpo = movil.json()
    assert cuerpo["heroImagenUrl"] == "/uploads/marca/desktop.jpg"
    assert cuerpo["heroImagenMobilUrl"] == "/uploads/marca/mobile.jpg"

    # Limpieza para no afectar otros tests.
    client.put(
        "/api/v1/configuracion-marca/hero",
        headers=headers,
        json={"variante": "desktop", "url": None},
    )
    client.put(
        "/api/v1/configuracion-marca/hero",
        headers=headers,
        json={"variante": "mobile", "url": None},
    )


def test_actualizar_presentacion_hero() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    respuesta = client.put(
        "/api/v1/configuracion-marca/hero/presentacion",
        headers=headers,
        json={"ajuste": "cover", "posicionX": 30, "posicionY": 70, "zoom": 120},
    )
    assert respuesta.status_code == 200, respuesta.text
    cuerpo = respuesta.json()
    assert cuerpo["heroAjuste"] == "cover"
    assert cuerpo["heroPosicionX"] == 30
    assert cuerpo["heroPosicionY"] == 70
    assert cuerpo["heroZoom"] == 120

    # Vuelve al valor por defecto para no afectar otros tests.
    client.put(
        "/api/v1/configuracion-marca/hero/presentacion",
        headers=headers,
        json={"ajuste": "contain", "posicionX": 50, "posicionY": 50, "zoom": 100},
    )


def test_presentacion_hero_rechaza_valores_fuera_de_rango() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    respuesta = client.put(
        "/api/v1/configuracion-marca/hero/presentacion",
        headers=headers,
        json={"ajuste": "cover", "posicionX": 200, "posicionY": 50, "zoom": 100},
    )
    assert respuesta.status_code == 422


def test_seleccionar_imagen_hero_requiere_autenticacion() -> None:
    response = client.put(
        "/api/v1/configuracion-marca/hero", json={"variante": "desktop", "url": "/uploads/marca/x.jpg"}
    )
    assert response.status_code == 401
