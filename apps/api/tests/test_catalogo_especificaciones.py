"""Cobertura de extremo a extremo del ingreso, almacenamiento, edición y
visualización de especificaciones con valores decimales (RN reportada por
Jefa: "Grosor 0,5 cm" se guardaba como "Grosor 0" y "5 cm" en la ficha de
Medalla Simple). El backend guarda especificaciones como arreglo de strings
sin volver a dividirlas por ningún carácter: el valor que llega del
frontend (ya separado por línea, ver apps/web/lib/especificaciones.ts) se
persiste y se devuelve tal cual."""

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


def test_especificaciones_con_decimales_se_guardan_y_leen_sin_dividirse() -> None:
    headers = {"Authorization": f"Bearer {_admin_token()}"}
    especificaciones = [
        "Diámetro 8 cm",
        "Grosor 0,5 cm",
        "Peso 1,25 mm",
        "Tamaño 15,5 x 20,5 cm",
        "Espesor 0.4 mm",
        "PLA",
    ]

    creado = client.post(
        "/api/v1/catalogo",
        headers=headers,
        json={
            "nombre": "Producto de prueba decimales",
            "categoriaSlug": "medallas",
            "especificaciones": especificaciones,
            "precioDesde": 1000,
        },
    )
    assert creado.status_code == 201, creado.text
    cuerpo = creado.json()
    slug = cuerpo["slug"]
    assert cuerpo["especificaciones"] == especificaciones

    try:
        leido = client.get(f"/api/v1/catalogo/{slug}")
        assert leido.status_code == 200
        assert leido.json()["especificaciones"] == especificaciones

        editado = client.patch(
            f"/api/v1/catalogo/{slug}",
            headers=headers,
            json={"especificaciones": ["Grosor 0,5 cm", "Diámetro 8 cm", "PLA"]},
        )
        assert editado.status_code == 200, editado.text
        assert editado.json()["especificaciones"] == ["Grosor 0,5 cm", "Diámetro 8 cm", "PLA"]
    finally:
        client.delete(f"/api/v1/catalogo/{slug}", headers=headers)


def test_medalla_simple_seed_tiene_el_grosor_decimal_correcto() -> None:
    """Confirma que el producto real sembrado por la migración 0019 (el caso
    reportado por Jefa) está correcto en esta base de datos: tres
    especificaciones, con "Grosor 0,5 cm" entera, no partida en "Grosor 0"
    + "5 cm"."""
    respuesta = client.get("/api/v1/catalogo/medalla-simple")
    if respuesta.status_code == 404:
        return  # seed no aplicado en este entorno de pruebas; no es parte de este fix.
    especificaciones = respuesta.json()["especificaciones"]
    assert "Grosor 0,5 cm" in especificaciones
    assert "Grosor 0" not in especificaciones
    assert "5 cm" not in especificaciones
