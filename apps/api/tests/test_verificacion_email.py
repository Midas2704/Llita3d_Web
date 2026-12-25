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


def _registrar(email: str) -> dict:
    response = client.post(
        "/api/v1/clientes/registro",
        json={
            "nombre": "Cliente verificación",
            "email": email,
            "telefono": "+56911112222",
            "password": "Prueba123",
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


def test_registro_nace_sin_verificar_y_con_token_de_prueba() -> None:
    registro = _registrar("sin-verificar@example.com")
    assert registro["cliente"]["emailVerificado"] is False
    assert registro["tokenVerificacion"]


def test_verificar_email_con_token_valido() -> None:
    registro = _registrar("verificar-ok@example.com")
    token = registro["tokenVerificacion"]
    headers = {"Authorization": f"Bearer {registro['access_token']}"}

    respuesta = client.get("/api/v1/clientes/verificar-email", params={"token": token})
    assert respuesta.status_code == 200, respuesta.text

    me = client.get("/api/v1/clientes/me", headers=headers)
    assert me.json()["emailVerificado"] is True


def test_verificar_email_con_token_invalido_falla() -> None:
    respuesta = client.get("/api/v1/clientes/verificar-email", params={"token": "no-existe"})
    assert respuesta.status_code == 400


def test_verificar_email_ya_verificado_no_falla() -> None:
    registro = _registrar("doble-verificacion@example.com")
    token = registro["tokenVerificacion"]
    primera = client.get("/api/v1/clientes/verificar-email", params={"token": token})
    assert primera.status_code == 200
    # El token se invalida tras usarse: reusarlo ahora debe fallar.
    segunda = client.get("/api/v1/clientes/verificar-email", params={"token": token})
    assert segunda.status_code == 400


def test_reenviar_verificacion_emite_token_nuevo() -> None:
    registro = _registrar("reenviar@example.com")
    headers = {"Authorization": f"Bearer {registro['access_token']}"}

    reenvio = client.post("/api/v1/clientes/reenviar-verificacion", headers=headers)
    assert reenvio.status_code == 200, reenvio.text
    nuevo_token = reenvio.json()["token"]
    assert nuevo_token and nuevo_token != registro["tokenVerificacion"]

    verificacion = client.get("/api/v1/clientes/verificar-email", params={"token": nuevo_token})
    assert verificacion.status_code == 200


def test_reenviar_verificacion_si_ya_esta_verificado_no_reenvia() -> None:
    registro = _registrar("ya-verificado@example.com")
    client.get("/api/v1/clientes/verificar-email", params={"token": registro["tokenVerificacion"]})
    headers = {"Authorization": f"Bearer {registro['access_token']}"}

    reenvio = client.post("/api/v1/clientes/reenviar-verificacion", headers=headers)
    assert reenvio.status_code == 200
    assert reenvio.json()["token"] is None


def test_comprar_directo_sin_verificar_falla_con_403() -> None:
    admin_headers = {"Authorization": f"Bearer {_admin_token()}"}
    registro = _registrar("comprar-sin-verificar@example.com")
    cliente_headers = {"Authorization": f"Bearer {registro['access_token']}"}

    producto = client.post(
        "/api/v1/tienda",
        json={
            "nombre": "Producto test verificación",
            "descripcion": "Producto de prueba",
            "categoriaSlug": "otros",
            "precio": 5000,
            "stock": 10,
            "estado": "DISPONIBLE",
        },
        headers=admin_headers,
    )
    assert producto.status_code == 201, producto.text
    slug_o_id = producto.json()["id"]

    compra = client.post(
        "/api/v1/pedidos/compra-directa",
        json={
            "productoSlug": slug_o_id,
            "productoNombre": producto.json()["nombre"],
            "cantidad": 1,
            "precioUnitario": 5000,
        },
        headers=cliente_headers,
    )
    assert compra.status_code == 403, compra.text

    client.get("/api/v1/clientes/verificar-email", params={"token": registro["tokenVerificacion"]})
    compra_ok = client.post(
        "/api/v1/pedidos/compra-directa",
        json={
            "productoSlug": slug_o_id,
            "productoNombre": producto.json()["nombre"],
            "cantidad": 1,
            "precioUnitario": 5000,
        },
        headers=cliente_headers,
    )
    assert compra_ok.status_code == 201, compra_ok.text
