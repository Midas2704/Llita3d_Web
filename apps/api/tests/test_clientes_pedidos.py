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
    # Sin RESEND_API_KEY (entorno de pruebas) el token de verificación viene
    # en la respuesta: se usa acá para dejar la cuenta verificada, ya que
    # comprar/pagar lo exige.
    verificacion = client.get(
        "/api/v1/clientes/verificar-email", params={"token": datos["tokenVerificacion"]}
    )
    assert verificacion.status_code == 200, verificacion.text
    return datos


def test_registro_y_login_cliente() -> None:
    email = "nuevo.cliente@example.com"
    registro = _registrar_cliente(email)
    assert registro["cliente"]["email"] == email

    login = client.post("/api/v1/clientes/login", json={"email": email, "password": "Prueba123"})
    assert login.status_code == 200
    token = login.json()["access_token"]

    me = client.get("/api/v1/clientes/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == email


def test_registro_duplicado_devuelve_409() -> None:
    email = "duplicado@example.com"
    _registrar_cliente(email)
    response = client.post(
        "/api/v1/clientes/registro",
        json={"nombre": "Otro", "email": email, "telefono": "+56911112222", "password": "Prueba123"},
    )
    assert response.status_code == 409


def test_cliente_token_no_accede_a_endpoints_de_staff() -> None:
    registro = _registrar_cliente("sinpermiso@example.com")
    response = client.get(
        "/api/v1/clientes", headers={"Authorization": f"Bearer {registro['access_token']}"}
    )
    assert response.status_code == 401


def test_flujo_pedido_cotizacion_pago() -> None:
    admin_token = _admin_token()
    staff_headers = {"Authorization": f"Bearer {admin_token}"}

    registro = _registrar_cliente("pedidos@example.com")
    cliente_headers = {"Authorization": f"Bearer {registro['access_token']}"}

    sin_pedidos = client.get("/api/v1/pedidos/mias", headers=cliente_headers)
    assert sin_pedidos.status_code == 200
    assert sin_pedidos.json() == []

    creado = client.post(
        "/api/v1/pedidos",
        json={
            "clienteEmail": "pedidos@example.com",
            "productoSlug": "llavero-nfc-digital",
            "productoNombre": "Llavero NFC digital",
            "cantidad": 10,
        },
        headers=staff_headers,
    )
    assert creado.status_code == 201, creado.text
    pedido = creado.json()
    assert pedido["estado"] == "SOLICITADO"
    pedido_id = pedido["id"]

    listado_staff = client.get(
        "/api/v1/pedidos", params={"cliente_email": "pedidos@example.com"}, headers=staff_headers
    )
    assert listado_staff.status_code == 200
    assert len(listado_staff.json()) == 1

    con_pedido = client.get("/api/v1/pedidos/mias", headers=cliente_headers)
    assert len(con_pedido.json()) == 1

    # Cliente no puede ver pedidos de otro cliente ni actualizar estados.
    otro = _registrar_cliente("otro@example.com")
    otro_headers = {"Authorization": f"Bearer {otro['access_token']}"}
    assert client.get(f"/api/v1/pedidos/{pedido_id}", headers=otro_headers).status_code == 404

    cotizado = client.patch(
        f"/api/v1/pedidos/{pedido_id}/estado",
        json={"estado": "COTIZADO", "total": 15000, "nota": "Cotización lista."},
        headers=staff_headers,
    )
    assert cotizado.status_code == 200
    assert cotizado.json()["estado"] == "COTIZADO"
    assert cotizado.json()["total"] == 15000.0

    pago = client.post(
        f"/api/v1/pedidos/{pedido_id}/pago",
        json={"metodo": "TRANSFERENCIA"},
        headers=cliente_headers,
    )
    assert pago.status_code == 200, pago.text
    assert pago.json()["estado"] == "PENDIENTE_PAGO"
    assert pago.json()["pago"]["metodo"] == "TRANSFERENCIA"

    pago_webpay_rechazado = client.post(
        f"/api/v1/pedidos/{pedido_id}/pago", json={"metodo": "WEBPAY"}, headers=cliente_headers
    )
    assert pago_webpay_rechazado.status_code in (409, 422)

    confirmado = client.post(
        f"/api/v1/pedidos/{pedido_id}/confirmar-pago",
        data={"nota": "Transferencia verificada."},
        files={"comprobante": ("comprobante.jpg", b"contenido-de-prueba", "image/jpeg")},
        headers=staff_headers,
    )
    assert confirmado.status_code == 200, confirmado.text
    # Pedido personalizado: el checkout ofreció el adelanto (50% por
    # defecto), así que al confirmarlo queda parcialmente pagado, no
    # "PAGADO" (eso es solo para un pago único de 100%).
    assert confirmado.json()["estado"] == "PAGADO_PARCIALMENTE"
    assert confirmado.json()["pago"]["confirmadoEn"] is not None
    assert confirmado.json()["pago"]["comprobanteUrl"] is not None


def test_certificado_solo_disponible_entregado() -> None:
    admin_token = _admin_token()
    staff_headers = {"Authorization": f"Bearer {admin_token}"}
    registro = _registrar_cliente("certificado@example.com")
    cliente_headers = {"Authorization": f"Bearer {registro['access_token']}"}

    creado = client.post(
        "/api/v1/pedidos",
        json={
            "clienteEmail": "certificado@example.com",
            "productoSlug": "llavero-nfc-digital",
            "productoNombre": "Llavero NFC digital",
            "cantidad": 2,
        },
        headers=staff_headers,
    )
    assert creado.status_code == 201, creado.text
    pedido_id = creado.json()["id"]

    # Todavía no está entregado: el certificado no está disponible.
    temprano = client.get(f"/api/v1/pedidos/{pedido_id}/certificado", headers=cliente_headers)
    assert temprano.status_code == 409

    entregado = client.patch(
        f"/api/v1/pedidos/{pedido_id}/estado",
        json={"estado": "ENTREGADO", "total": 10000, "nota": "Entregado al cliente."},
        headers=staff_headers,
    )
    assert entregado.status_code == 200

    # El cliente dueño puede descargarlo.
    certificado_cliente = client.get(f"/api/v1/pedidos/{pedido_id}/certificado", headers=cliente_headers)
    assert certificado_cliente.status_code == 200
    assert certificado_cliente.headers["content-type"] == "application/pdf"
    assert certificado_cliente.content.startswith(b"%PDF")

    # Staff también puede descargarlo.
    certificado_staff = client.get(f"/api/v1/pedidos/{pedido_id}/certificado", headers=staff_headers)
    assert certificado_staff.status_code == 200

    # Otro cliente no puede descargar el certificado de este pedido.
    otro = _registrar_cliente("otro.certificado@example.com")
    otro_headers = {"Authorization": f"Bearer {otro['access_token']}"}
    sin_permiso = client.get(f"/api/v1/pedidos/{pedido_id}/certificado", headers=otro_headers)
    assert sin_permiso.status_code == 404


def test_submissions_publicas_y_lectura_staff() -> None:
    admin_token = _admin_token()
    cotizacion = client.post(
        "/api/v1/submissions/cotizacion",
        json={"datos": {"producto": "Llavero", "cantidad": 10, "nombre": "Ana", "email": "ana@example.com"}},
    )
    assert cotizacion.status_code == 201
    assert cotizacion.json()["referencia"].startswith("SOL-")

    contacto = client.post(
        "/api/v1/submissions/contacto",
        json={"datos": {"nombre": "Ana", "email": "ana@example.com", "mensaje": "Hola, tengo una duda."}},
    )
    assert contacto.status_code == 201
    assert contacto.json()["referencia"].startswith("CTC-")

    listado = client.get(
        "/api/v1/submissions", headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert listado.status_code == 200
    assert len(listado.json()) >= 2

    sin_auth = client.get("/api/v1/submissions")
    assert sin_auth.status_code == 401


def test_crear_staff_por_superadmin() -> None:
    admin_token = _admin_token()
    response = client.post(
        "/api/v1/admin/users",
        json={
            "email": "comercial.real@llita3d.cl",
            "full_name": "Equipo Comercial",
            "password": "ClaveSegura123",
            "role": "COMERCIAL",
        },
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert response.status_code == 201, response.text
    assert response.json()["roles"] == ["COMERCIAL"]

    login = client.post(
        "/api/v1/auth/login", json={"email": "comercial.real@llita3d.cl", "password": "ClaveSegura123"}
    )
    assert login.status_code == 200
