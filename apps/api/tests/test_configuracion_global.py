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


def test_obtener_global_es_publico() -> None:
    response = client.get("/api/v1/configuracion/global")
    assert response.status_code == 200
    data = response.json()
    assert data["horarioAtencion"]
    assert data["zonaCobertura"]
    assert data["tiempoRespuestaCotizacion"]
    assert data["emailContactoPublico"]
    assert isinstance(data["impresion3dMaquinas"], list) and len(data["impresion3dMaquinas"]) > 0
    assert isinstance(data["impresion3dMateriales"], list) and len(data["impresion3dMateriales"]) > 0


def test_actualizar_global_requiere_superadmin() -> None:
    response = client.put("/api/v1/configuracion/global", json={"horarioAtencion": "Todos los días"})
    assert response.status_code == 401


def test_actualizar_global_cambia_valores_parcialmente() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    response = client.put(
        "/api/v1/configuracion/global",
        headers=headers,
        json={
            "horarioAtencion": "Lunes a sábado, 10:00 a 20:00",
            "limiteIntentosIaDiseno": 5,
            "impresion3dMateriales": [{"nombre": "PLA", "texto": "Material de prueba."}],
        },
    )
    assert response.status_code == 200, response.text
    data = response.json()
    assert data["horarioAtencion"] == "Lunes a sábado, 10:00 a 20:00"
    assert data["limiteIntentosIaDiseno"] == 5
    assert data["impresion3dMateriales"] == [{"nombre": "PLA", "texto": "Material de prueba."}]
    # Campos no enviados no cambian.
    assert data["zonaCobertura"]

    # Deja la configuración como estaba para no afectar otros tests.
    restaurar = client.put(
        "/api/v1/configuracion/global",
        headers=headers,
        json={
            "horarioAtencion": "Lunes a viernes, 9:00 a 18:00 hrs.",
            "limiteIntentosIaDiseno": 3,
            "impresion3dMateriales": [
                {"nombre": "PLA", "texto": "El más usado para piezas decorativas de interior."},
                {"nombre": "PETG", "texto": "Más resistente, tolerante a la humedad y el sol."},
                {"nombre": "TPU", "texto": "Flexible y resistente a la abrasión."},
            ],
        },
    )
    assert restaurar.status_code == 200


def test_faq_publico_y_crud() -> None:
    token = _admin_token()
    headers = {"Authorization": f"Bearer {token}"}

    publico = client.get("/api/v1/configuracion/faq/publico")
    assert publico.status_code == 200
    activas_iniciales = len(publico.json())
    assert activas_iniciales > 0  # sembradas por la migración 0035

    creada = client.post(
        "/api/v1/configuracion/faq",
        headers=headers,
        json={"pregunta": "¿Hacen envíos a regiones?", "respuesta": "Sí, a todo Chile."},
    )
    assert creada.status_code == 201, creada.text
    pregunta_id = creada.json()["id"]
    assert creada.json()["activa"] is True

    # Nace activa: ya aparece en el público.
    publico_tras_crear = client.get("/api/v1/configuracion/faq/publico")
    assert len(publico_tras_crear.json()) == activas_iniciales + 1

    desactivada = client.patch(
        f"/api/v1/configuracion/faq/{pregunta_id}",
        headers=headers,
        json={"activa": False},
    )
    assert desactivada.status_code == 200
    assert desactivada.json()["activa"] is False

    publico_tras_desactivar = client.get("/api/v1/configuracion/faq/publico")
    assert len(publico_tras_desactivar.json()) == activas_iniciales

    eliminar = client.delete(f"/api/v1/configuracion/faq/{pregunta_id}", headers=headers)
    assert eliminar.status_code == 204


def test_faq_requiere_rol_marketing_o_superadmin() -> None:
    response = client.post(
        "/api/v1/configuracion/faq", json={"pregunta": "¿Prueba?", "respuesta": "Respuesta de prueba."}
    )
    assert response.status_code == 401
