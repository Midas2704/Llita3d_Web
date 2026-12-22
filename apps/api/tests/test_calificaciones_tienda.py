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


def _registrar_cliente(email: str) -> dict:
    response = client.post(
        "/api/v1/clientes/registro",
        json={
            "nombre": "Cliente de prueba",
            "email": email,
            "telefono": "+56911112222",
            "password": "Prueba123",
        },
    )
    assert response.status_code == 201, response.text
    datos = response.json()
    verificacion = client.get(
        "/api/v1/clientes/verificar-email", params={"token": datos["tokenVerificacion"]}
    )
    assert verificacion.status_code == 200, verificacion.text
    return datos


def test_compra_directa_y_calificacion() -> None:
    admin_token = _admin_token()
    staff_headers = {"Authorization": f"Bearer {admin_token}"}

    registro = _registrar_cliente("tienda@example.com")
    cliente_headers = {"Authorization": f"Bearer {registro['access_token']}"}

    compra = client.post(
        "/api/v1/pedidos/compra-directa",
        json={
            "productoSlug": "llavero-nfc-digital",
            "productoNombre": "Llavero NFC digital",
            "cantidad": 2,
            "precioUnitario": 5000,
        },
        headers=cliente_headers,
    )
    assert compra.status_code == 201, compra.text
    pedido = compra.json()
    assert pedido["estado"] == "COTIZADO"
    assert pedido["total"] == 10000.0
    pedido_id = pedido["id"]

    # No se puede calificar antes de estar entregado.
    temprano = client.post(
        f"/api/v1/pedidos/{pedido_id}/calificar", json={"estrellas": 5}, headers=cliente_headers
    )
    assert temprano.status_code == 409

    # Tampoco se puede marcar como recibido si no está LISTO.
    recibir_temprano = client.post(f"/api/v1/pedidos/{pedido_id}/recibir", headers=cliente_headers)
    assert recibir_temprano.status_code == 409

    listo = client.patch(
        f"/api/v1/pedidos/{pedido_id}/estado",
        json={"estado": "LISTO"},
        headers=staff_headers,
    )
    assert listo.status_code == 200

    recibido = client.post(f"/api/v1/pedidos/{pedido_id}/recibir", headers=cliente_headers)
    assert recibido.status_code == 200
    assert recibido.json()["estado"] == "ENTREGADO"

    calificado = client.post(
        f"/api/v1/pedidos/{pedido_id}/calificar",
        json={"estrellas": 5, "comentario": "Excelente"},
        headers=cliente_headers,
    )
    assert calificado.status_code == 200, calificado.text
    assert calificado.json()["calificacion"]["estrellas"] == 5

    # No se puede calificar dos veces.
    repetido = client.post(
        f"/api/v1/pedidos/{pedido_id}/calificar", json={"estrellas": 1}, headers=cliente_headers
    )
    assert repetido.status_code == 409

    resumen = client.get("/api/v1/calificaciones/resumen")
    assert resumen.status_code == 200
    body = resumen.json()
    assert body["total"] >= 1
    assert body["satisfechos"] >= 1

    recientes = client.get("/api/v1/calificaciones/recientes")
    assert recientes.status_code == 200
    filas = recientes.json()
    assert any(f["comentario"] == "Excelente" and f["nombreCliente"] == "Cliente" for f in filas)

    por_producto = client.get("/api/v1/calificaciones/producto/llavero-nfc-digital")
    assert por_producto.status_code == 200
    resumen_producto = por_producto.json()
    assert resumen_producto["total"] >= 1
    assert resumen_producto["promedio"] == 5.0
    assert any(r["comentario"] == "Excelente" for r in resumen_producto["resenas"])

    agregado = client.get("/api/v1/calificaciones/por-producto")
    assert agregado.status_code == 200
    assert "llavero-nfc-digital" in agregado.json()["resumenes"]

    # "Pedir de nuevo": crea una nueva solicitud de cotización con el mismo producto/cantidad.
    reordenado = client.post(f"/api/v1/pedidos/{pedido_id}/reordenar", headers=cliente_headers)
    assert reordenado.status_code == 201, reordenado.text
    assert reordenado.json()["referencia"].startswith("SOL-")
