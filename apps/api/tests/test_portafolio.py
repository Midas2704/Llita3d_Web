import io
import os

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

# Encabezado JPEG mínimo (basta para que el content-type declarado + los
# primeros bytes pasen la validación de formato del endpoint).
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


def _crear_trabajo(headers: dict, titulo: str = "Medallas maratón", categoria: str = "deportivo") -> dict:
    archivo = io.BytesIO(IMAGEN_JPEG_1X1)
    response = client.post(
        "/api/v1/portafolio",
        headers=headers,
        data={
            "titulo": titulo,
            "descripcion": "Trabajo de prueba",
            "categoria": categoria,
            "visible": "true",
        },
        files={"imagen": ("foto.jpg", archivo, "image/jpeg")},
    )
    assert response.status_code == 201, response.text
    return response.json()


def test_requiere_autenticacion_para_listar_admin() -> None:
    response = client.get("/api/v1/portafolio")
    assert response.status_code == 401


def test_crear_listar_y_filtrar_publico() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    creado = _crear_trabajo(headers)
    assert creado["categoria"] == "deportivo"
    assert creado["visible"] is True
    assert creado["imagenUrl"].startswith("/uploads/portafolio/")

    listado_admin = client.get("/api/v1/portafolio", headers=headers)
    assert listado_admin.status_code == 200
    assert any(t["id"] == creado["id"] for t in listado_admin.json())

    publico = client.get("/api/v1/portafolio/publico")
    assert publico.status_code == 200
    assert any(t["id"] == creado["id"] for t in publico.json())

    filtrado = client.get("/api/v1/portafolio/publico", params={"categoria": "corporativo"})
    assert filtrado.status_code == 200
    assert all(t["categoria"] == "corporativo" for t in filtrado.json())


def test_actualizar_ocultar_y_no_mostrar_en_publico() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    creado = _crear_trabajo(headers, titulo="Trofeos torneo", categoria="especial")

    actualizado = client.patch(
        f"/api/v1/portafolio/{creado['id']}",
        headers=headers,
        json={"visible": False, "titulo": "Trofeos de torneo barrial"},
    )
    assert actualizado.status_code == 200
    assert actualizado.json()["visible"] is False
    assert actualizado.json()["titulo"] == "Trofeos de torneo barrial"

    publico = client.get("/api/v1/portafolio/publico")
    assert all(t["id"] != creado["id"] for t in publico.json())


def test_reordenar() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    primero = _crear_trabajo(headers, titulo="Trabajo A", categoria="reorden")
    segundo = _crear_trabajo(headers, titulo="Trabajo B", categoria="reorden")

    respuesta = client.patch(
        "/api/v1/portafolio/orden",
        headers=headers,
        json={"items": [{"id": primero["id"], "orden": 99}, {"id": segundo["id"], "orden": 1}]},
    )
    assert respuesta.status_code == 200
    body = respuesta.json()
    posiciones = {t["id"]: i for i, t in enumerate(body)}
    assert posiciones[segundo["id"]] < posiciones[primero["id"]]


def test_eliminar() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    creado = _crear_trabajo(headers, titulo="Trabajo a borrar", categoria="borrar")

    eliminado = client.delete(f"/api/v1/portafolio/{creado['id']}", headers=headers)
    assert eliminado.status_code == 204

    publico = client.get("/api/v1/portafolio/publico")
    assert all(t["id"] != creado["id"] for t in publico.json())


def test_normaliza_espacios_de_categoria_al_crear() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    creado = _crear_trabajo(headers, titulo="Trabajo espacios", categoria="  Proyectos   personalizados  ")
    assert creado["categoria"] == "Proyectos personalizados"


def test_reutiliza_grafia_existente_de_categoria() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    primero = _crear_trabajo(headers, titulo="Original grafía", categoria="Diseños únicos")
    assert primero["categoria"] == "Diseños únicos"

    # Misma categoría, pero con mayúsculas/espacios distintos: debe reusar
    # la grafía ya guardada, no crear un filtro aparte (bug reportado con
    # "Proyectos Personalizados" vs "Proyectos personalizados").
    segundo = _crear_trabajo(headers, titulo="Otra grafía", categoria="diseños   ÚNICOS")
    assert segundo["categoria"] == "Diseños únicos"

    publico = client.get("/api/v1/portafolio/publico")
    categorias = {t["categoria"] for t in publico.json() if t["titulo"] in ("Original grafía", "Otra grafía")}
    assert categorias == {"Diseños únicos"}


def test_no_fusiona_categorias_con_significado_distinto() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    medalla = _crear_trabajo(headers, titulo="Medalla básica", categoria="Medallas")
    medalla_simple = _crear_trabajo(headers, titulo="Medalla simple básica", categoria="Medallas Simple")
    assert medalla["categoria"] == "Medallas"
    assert medalla_simple["categoria"] == "Medallas Simple"


def test_normaliza_categoria_al_actualizar() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    _crear_trabajo(headers, titulo="Base editar", categoria="Packs corporativos")
    creado = _crear_trabajo(headers, titulo="Trabajo a editar", categoria="otra cosa")

    actualizado = client.patch(
        f"/api/v1/portafolio/{creado['id']}",
        headers=headers,
        json={"categoria": "  packs   CORPORATIVOS  "},
    )
    assert actualizado.status_code == 200
    assert actualizado.json()["categoria"] == "Packs corporativos"


def test_rechaza_formato_de_imagen_no_soportado() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}
    archivo = io.BytesIO(b"no es una imagen real")
    response = client.post(
        "/api/v1/portafolio",
        headers=headers,
        data={"titulo": "Trabajo inválido", "descripcion": "", "categoria": "deportivo", "visible": "true"},
        files={"imagen": ("archivo.txt", archivo, "text/plain")},
    )
    assert response.status_code == 400
