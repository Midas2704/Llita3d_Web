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
            "nombre": "Cliente Misiones",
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


def _pagar_pedido_con_pago_manual(pedido_id: str, monto: float, staff_headers: dict) -> dict:
    respuesta = client.post(
        f"/api/v1/pedidos/{pedido_id}/pagos/manual",
        data={"monto": str(monto), "metodo": "TRANSFERENCIA"},
        files={"comprobante": ("comprobante.jpg", b"contenido-de-prueba", "image/jpeg")},
        headers=staff_headers,
    )
    assert respuesta.status_code == 201, respuesta.text
    return respuesta.json()


def test_mision_actividad_se_completa_sola_al_pagar_primer_pedido() -> None:
    admin_token = _admin_token()
    staff_headers = {"Authorization": f"Bearer {admin_token}"}

    mision = client.post(
        "/api/v1/admin/misiones",
        json={
            "nombre": "Bienvenida",
            "descripcion": "Tu primer pedido pagado te regala un descuento.",
            "tipo": "ACTIVIDAD",
            "activo": True,
            "condicionTipo": "PRIMER_PEDIDO",
            "recompensaTipo": "DESCUENTO_PCT",
            "recompensaValor": 10,
            "usosPorCliente": 1,
        },
        headers=staff_headers,
    )
    assert mision.status_code == 201, mision.text
    mision_id = mision.json()["id"]

    registro = _registrar_cliente("misiones-actividad@example.com")
    cliente_headers = {"Authorization": f"Bearer {registro['access_token']}"}

    disponibles_antes = client.get("/api/v1/clientes/misiones", headers=cliente_headers)
    assert disponibles_antes.status_code == 200
    estado_antes = next(d for d in disponibles_antes.json() if d["mision"]["id"] == mision_id)
    assert estado_antes["vecesCompletadas"] == 0

    compra = client.post(
        "/api/v1/pedidos/compra-directa",
        json={
            "productoSlug": "llavero-nfc-digital",
            "productoNombre": "Llavero NFC digital",
            "cantidad": 1,
            "precioUnitario": 5000,
        },
        headers=cliente_headers,
    )
    assert compra.status_code == 201, compra.text
    pedido_id = compra.json()["id"]

    pedido_pagado = _pagar_pedido_con_pago_manual(pedido_id, 5000, staff_headers)
    assert pedido_pagado["estado"] == "PAGADO"

    disponibles_despues = client.get("/api/v1/clientes/misiones", headers=cliente_headers)
    estado_despues = next(d for d in disponibles_despues.json() if d["mision"]["id"] == mision_id)
    assert estado_despues["vecesCompletadas"] == 1
    assert estado_despues["puedeCompletarDeNuevo"] is False
    assert len(estado_despues["completadasSinCanjear"]) == 1

    completada_id = estado_despues["completadasSinCanjear"][0]["id"]
    canje = client.post(
        f"/api/v1/clientes/misiones/completadas/{completada_id}/canjear", headers=cliente_headers
    )
    assert canje.status_code == 200, canje.text
    assert canje.json()["completada"]["codigoCupon"].startswith("MISION-")

    # No se puede canjear dos veces.
    doble_canje = client.post(
        f"/api/v1/clientes/misiones/completadas/{completada_id}/canjear", headers=cliente_headers
    )
    assert doble_canje.status_code == 409

    # Un segundo pedido pagado no vuelve a completar la misión (usosPorCliente=1).
    compra2 = client.post(
        "/api/v1/pedidos/compra-directa",
        json={
            "productoSlug": "llavero-nfc-digital",
            "productoNombre": "Llavero NFC digital",
            "cantidad": 1,
            "precioUnitario": 5000,
        },
        headers=cliente_headers,
    )
    pedido2_id = compra2.json()["id"]
    _pagar_pedido_con_pago_manual(pedido2_id, 5000, staff_headers)

    disponibles_final = client.get("/api/v1/clientes/misiones", headers=cliente_headers)
    estado_final = next(d for d in disponibles_final.json() if d["mision"]["id"] == mision_id)
    assert estado_final["vecesCompletadas"] == 1


def test_mision_rrss_requiere_revision_staff() -> None:
    admin_token = _admin_token()
    staff_headers = {"Authorization": f"Bearer {admin_token}"}

    mision = client.post(
        "/api/v1/admin/misiones",
        json={
            "nombre": "Sube tu pieza a Instagram",
            "tipo": "RRSS",
            "descripcionAccion": "Sube un reel mostrando tu pieza en Instagram.",
            "requiereUrl": True,
            "recompensaTipo": "REGALO_TEXTO",
            "recompensaTexto": "Llavero de regalo en tu próximo pedido",
            "usosPorCliente": 1,
        },
        headers=staff_headers,
    )
    assert mision.status_code == 201, mision.text
    mision_id = mision.json()["id"]

    registro = _registrar_cliente("misiones-rrss@example.com")
    cliente_headers = {"Authorization": f"Bearer {registro['access_token']}"}

    sin_url = client.post(
        f"/api/v1/clientes/misiones/{mision_id}/reclamar", json={}, headers=cliente_headers
    )
    assert sin_url.status_code == 422

    reclamo = client.post(
        f"/api/v1/clientes/misiones/{mision_id}/reclamar",
        json={"urlEvidencia": "https://instagram.com/p/abc123", "notaCliente": "Acá está mi reel"},
        headers=cliente_headers,
    )
    assert reclamo.status_code == 201, reclamo.text
    assert reclamo.json()["estado"] == "PENDIENTE"
    completada_id = reclamo.json()["id"]

    # No se puede canjear todavía (sigue pendiente de revisión).
    canje_temprano = client.post(
        f"/api/v1/clientes/misiones/completadas/{completada_id}/canjear", headers=cliente_headers
    )
    assert canje_temprano.status_code == 409

    # No se puede volver a reclamar mientras hay una pendiente.
    reclamo_duplicado = client.post(
        f"/api/v1/clientes/misiones/{mision_id}/reclamar",
        json={"urlEvidencia": "https://instagram.com/p/otro"},
        headers=cliente_headers,
    )
    assert reclamo_duplicado.status_code == 409

    pendientes = client.get("/api/v1/admin/misiones/pendientes", headers=staff_headers)
    assert pendientes.status_code == 200
    assert any(p["id"] == completada_id for p in pendientes.json())

    revisar = client.patch(
        f"/api/v1/admin/misiones/completadas/{completada_id}",
        json={"aprobar": True, "notaStaff": "Reel verificado."},
        headers=staff_headers,
    )
    assert revisar.status_code == 200, revisar.text
    assert revisar.json()["estado"] == "APROBADA"

    # No se puede revisar dos veces.
    revisar_de_nuevo = client.patch(
        f"/api/v1/admin/misiones/completadas/{completada_id}",
        json={"aprobar": False},
        headers=staff_headers,
    )
    assert revisar_de_nuevo.status_code == 409

    canje = client.post(
        f"/api/v1/clientes/misiones/completadas/{completada_id}/canjear", headers=cliente_headers
    )
    assert canje.status_code == 200, canje.text
    assert "Llavero de regalo" in canje.json()["mensaje"]


def test_misiones_destacadas_publico() -> None:
    admin_token = _admin_token()
    staff_headers = {"Authorization": f"Bearer {admin_token}"}

    client.post(
        "/api/v1/admin/misiones",
        json={
            "nombre": "Misión destacada",
            "tipo": "RRSS",
            "descripcionAccion": "Sube una foto de tu pieza.",
            "recompensaTipo": "DESCUENTO_PCT",
            "recompensaValor": 15,
        },
        headers=staff_headers,
    )

    destacadas = client.get("/api/v1/misiones/destacadas")
    assert destacadas.status_code == 200
    assert any(m["nombre"] == "Misión destacada" for m in destacadas.json())
    assert all("recompensaResumen" in m for m in destacadas.json())


def test_validaciones_de_creacion_de_mision() -> None:
    admin_token = _admin_token()
    staff_headers = {"Authorization": f"Bearer {admin_token}"}

    sin_condicion = client.post(
        "/api/v1/admin/misiones",
        json={
            "nombre": "Mal configurada",
            "tipo": "ACTIVIDAD",
            "recompensaTipo": "PUNTOS",
            "recompensaValor": 100,
        },
        headers=staff_headers,
    )
    assert sin_condicion.status_code == 422

    sin_descripcion_accion = client.post(
        "/api/v1/admin/misiones",
        json={
            "nombre": "Mal configurada RRSS",
            "tipo": "RRSS",
            "recompensaTipo": "REGALO_TEXTO",
            "recompensaTexto": "Algo",
        },
        headers=staff_headers,
    )
    assert sin_descripcion_accion.status_code == 422
