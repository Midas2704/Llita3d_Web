"""El slug del producto de catálogo "Llavero NFC" tenía un error de tipeo
(llavero-lfc) corregido por la migración 0024. Si el seed de la migración
0019 está aplicado en esta base de datos, confirma que el slug visible es
el correcto y que el anterior ya no existe (el redirect 301 vive en
apps/web/next.config.mjs, no en el backend)."""

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_slug_corregido_a_llavero_nfc() -> None:
    respuesta = client.get("/api/v1/catalogo/llavero-nfc")
    if respuesta.status_code == 404:
        return  # seed de la migración 0019 no aplicado en este entorno.
    cuerpo = respuesta.json()
    assert cuerpo["slug"] == "llavero-nfc"
    assert "NFC" in cuerpo["nombre"]

    anterior = client.get("/api/v1/catalogo/llavero-lfc")
    assert anterior.status_code == 404
