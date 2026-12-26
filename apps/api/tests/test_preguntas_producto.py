import os

from fastapi.testclient import TestClient

from app.core.rate_limit import preguntas_producto_limiter
from app.main import app

client = TestClient(app)

PRODUCTO_SLUG = "medalla-simple"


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


def setup_function() -> None:
    preguntas_producto_limiter.reset()


def test_crear_pregunta_sin_login_exige_nombre() -> None:
    response = client.post(
        f"/api/v1/catalogo/{PRODUCTO_SLUG}/preguntas",
        json={"pregunta": "¿Qué material usan para esta medalla?"},
    )
    assert response.status_code == 422


def test_crear_pregunta_anonima_aparece_como_pendiente() -> None:
    creada = client.post(
        f"/api/v1/catalogo/{PRODUCTO_SLUG}/preguntas",
        json={"nombrePreguntador": "Visitante", "pregunta": "¿Tienen stock permanente?"},
    )
    assert creada.status_code == 201, creada.text
    datos = creada.json()
    assert datos["nombrePreguntador"] == "Visitante"
    assert datos["respuesta"] is None

    publicas = client.get(f"/api/v1/catalogo/{PRODUCTO_SLUG}/preguntas")
    assert publicas.status_code == 200
    assert any(p["id"] == datos["id"] for p in publicas.json())


def test_producto_inexistente_devuelve_404() -> None:
    response = client.post(
        "/api/v1/catalogo/no-existe/preguntas",
        json={"nombrePreguntador": "Visitante", "pregunta": "¿Esto existe?"},
    )
    assert response.status_code == 404


def test_rate_limit_tres_por_ip_por_dia() -> None:
    for _ in range(3):
        respuesta = client.post(
            f"/api/v1/catalogo/{PRODUCTO_SLUG}/preguntas",
            json={"nombrePreguntador": "Visitante", "pregunta": "¿Pregunta repetida?"},
        )
        assert respuesta.status_code == 201

    bloqueada = client.post(
        f"/api/v1/catalogo/{PRODUCTO_SLUG}/preguntas",
        json={"nombrePreguntador": "Visitante", "pregunta": "¿Una más?"},
    )
    assert bloqueada.status_code == 429


def test_listado_publico_no_muestra_ocultas_ni_de_otro_producto() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    creada = client.post(
        f"/api/v1/catalogo/{PRODUCTO_SLUG}/preguntas",
        json={"nombrePreguntador": "Visitante", "pregunta": "¿Pregunta a ocultar?"},
    ).json()
    client.patch(f"/api/v1/admin/preguntas/{creada['id']}", headers=headers, json={"visible": False})

    publicas = client.get(f"/api/v1/catalogo/{PRODUCTO_SLUG}/preguntas").json()
    assert all(p["id"] != creada["id"] for p in publicas)

    otro_producto = client.get("/api/v1/catalogo/medalla-plus/preguntas").json()
    assert all(p["productoSlug"] == "medalla-plus" for p in otro_producto)


def test_admin_requiere_rol() -> None:
    response = client.get("/api/v1/admin/preguntas")
    assert response.status_code == 401


def test_admin_responde_y_queda_visible_con_respuesta_primero() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    pendiente = client.post(
        f"/api/v1/catalogo/{PRODUCTO_SLUG}/preguntas",
        json={"nombrePreguntador": "Ana", "pregunta": "¿Cuánto demora el envío?"},
    ).json()

    listado_admin = client.get("/api/v1/admin/preguntas", headers=headers)
    assert listado_admin.status_code == 200
    assert any(p["id"] == pendiente["id"] for p in listado_admin.json())

    conteo = client.get("/api/v1/admin/preguntas/pendientes-count", headers=headers)
    assert conteo.status_code == 200
    assert conteo.json()["pendientes"] >= 1

    respondida = client.patch(
        f"/api/v1/admin/preguntas/{pendiente['id']}",
        headers=headers,
        json={"respuesta": "El envío demora entre 3 y 5 días hábiles."},
    )
    assert respondida.status_code == 200
    assert respondida.json()["respuesta"] == "El envío demora entre 3 y 5 días hábiles."
    assert respondida.json()["respondidoPorNombre"]

    publicas = client.get(f"/api/v1/catalogo/{PRODUCTO_SLUG}/preguntas").json()
    con_respuesta = [p for p in publicas if p["respuesta"]]
    sin_respuesta = [p for p in publicas if not p["respuesta"]]
    if con_respuesta and sin_respuesta:
        assert publicas.index(con_respuesta[0]) < publicas.index(sin_respuesta[0])
