import hashlib
import secrets
import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_cliente, require_roles
from app.core.config import settings
from app.core.rate_limit import (
    client_ip,
    login_limiter,
    recuperacion_password_limiter,
    reenvio_verificacion_limiter,
)
from app.core.security import (
    create_access_token,
    generar_token_recuperacion,
    hash_password,
    hash_token,
    verify_password,
)
from app.db.base import get_db
from app.models.comercial import (
    Cliente,
    Pedido,
    PushSubscription,
    ReferidoDescuento,
    TokenRecuperacionPassword,
    generar_codigo_referido_aleatorio,
)
from app.models.rbac import RoleName
from app.schemas.comercial import (
    ActualizarPerfilClienteRequest,
    ClienteConTokenResponse,
    ClienteResponse,
    LoginClienteRequest,
    MisReferidosResponse,
    NuevaPasswordRequest,
    PushSubscriptionDeleteRequest,
    PushSubscriptionRequest,
    RecuperarPasswordRequest,
    RecuperarPasswordResponse,
    ReenviarVerificacionResponse,
    ReferidoResponse,
    RegistroClienteRequest,
    VerificarEmailResponse,
)
from app.services.email import enviar_bienvenida, enviar_reset_password, enviar_verificacion_email

TTL_TOKEN_RECUPERACION = timedelta(hours=1)

router = APIRouter(prefix="/clientes", tags=["clientes"])

TTL_TOKEN_VERIFICACION = timedelta(hours=1)


def _generar_codigo_referido_unico(db: Session) -> str:
    for _ in range(10):
        codigo = generar_codigo_referido_aleatorio()
        if db.scalar(select(Cliente).where(Cliente.codigo_referido == codigo)) is None:
            return codigo
    raise RuntimeError("No se pudo generar un código de referido único.")


def _token_para(cliente: Cliente) -> str:
    return create_access_token(
        subject=str(cliente.id),
        token_type="cliente",
        extra_claims={"email": cliente.email, "nombre": cliente.nombre},
    )


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _emitir_token_verificacion(cliente: Cliente) -> str:
    """Genera un token de verificación nuevo para `cliente`, lo guarda
    (hasheado) con vigencia de 1 hora, y devuelve el token en texto plano
    para incluirlo en el link del email."""
    token = secrets.token_urlsafe(32)
    cliente.token_verificacion_hash = _hash_token(token)
    cliente.token_verificacion_expira = datetime.now(timezone.utc) + TTL_TOKEN_VERIFICACION
    return token


def _enviar_email_verificacion(cliente: Cliente, token: str) -> None:
    link = f"{settings.public_web_url.rstrip('/')}/mi-cuenta/verificar-email?token={token}"
    enviar_verificacion_email(cliente.email, cliente.nombre, link)


@router.post("/registro", response_model=ClienteConTokenResponse, status_code=status.HTTP_201_CREATED)
def registro(payload: RegistroClienteRequest, db: Session = Depends(get_db)) -> ClienteConTokenResponse:
    existente = db.scalar(select(Cliente).where(Cliente.email == payload.email))
    if existente is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "Ya existe una cuenta con ese correo.")

    referidor = None
    codigo_referido_input = (payload.codigoReferido or "").strip().upper()
    if codigo_referido_input:
        referidor = db.scalar(select(Cliente).where(Cliente.codigo_referido == codigo_referido_input))
        if referidor is None:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "El código de referido no es válido.")

    cliente = Cliente(
        nombre=payload.nombre,
        email=payload.email,
        hashed_password=hash_password(payload.password),
        telefono=payload.telefono,
        codigo_referido=_generar_codigo_referido_unico(db),
        referido_por_id=referidor.id if referidor is not None else None,
    )
    token_verificacion = _emitir_token_verificacion(cliente)
    db.add(cliente)
    db.commit()
    db.refresh(cliente)
    enviar_bienvenida(cliente.email, cliente.nombre)
    _enviar_email_verificacion(cliente, token_verificacion)
    return ClienteConTokenResponse(
        cliente=ClienteResponse.from_model(cliente),
        access_token=_token_para(cliente),
        tokenVerificacion=token_verificacion if not settings.resend_api_key else None,
    )


@router.post("/login", response_model=ClienteConTokenResponse)
def login(
    payload: LoginClienteRequest, request: Request, db: Session = Depends(get_db)
) -> ClienteConTokenResponse:
    ip = client_ip(request)
    login_limiter.verificar(ip)

    cliente = db.scalar(select(Cliente).where(Cliente.email == payload.email))
    valido = cliente is not None and cliente.is_active
    valido = valido and verify_password(payload.password, cliente.hashed_password)
    if not valido:
        login_limiter.registrar_fallo(ip)
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Correo o contraseña incorrectos.")

    login_limiter.registrar_exito(ip)
    return ClienteConTokenResponse(
        cliente=ClienteResponse.from_model(cliente), access_token=_token_para(cliente)
    )


@router.post("/recuperar-contrasena", response_model=RecuperarPasswordResponse)
def recuperar_contrasena(
    payload: RecuperarPasswordRequest, request: Request, db: Session = Depends(get_db)
) -> RecuperarPasswordResponse:
    ip = client_ip(request)
    recuperacion_password_limiter.consumir(ip)

    mensaje = "Si el correo está registrado, enviamos instrucciones para recuperar la contraseña."
    cliente = db.scalar(select(Cliente).where(Cliente.email == payload.email))
    if cliente is None or not cliente.is_active:
        # Mismo mensaje tanto si el correo existe como si no, para no revelar
        # qué correos tienen cuenta.
        return RecuperarPasswordResponse(mensaje=mensaje)

    token = generar_token_recuperacion()
    db.add(
        TokenRecuperacionPassword(
            cliente_id=cliente.id,
            token_hash=hash_token(token),
            expira_en=datetime.now(timezone.utc) + TTL_TOKEN_RECUPERACION,
        )
    )
    db.commit()

    link = f"{settings.public_web_url}/mi-cuenta/nueva-contrasena?token={token}"
    enviar_reset_password(cliente.email, link)
    if settings.email_habilitado:
        return RecuperarPasswordResponse(mensaje=mensaje)
    # Sin RESEND_API_KEY configurada (desarrollo/pruebas): se devuelve el
    # token para poder probar el flujo completo sin depender de un email real.
    return RecuperarPasswordResponse(mensaje=mensaje, token=token)


@router.post("/nueva-contrasena", status_code=status.HTTP_204_NO_CONTENT)
def nueva_contrasena(payload: NuevaPasswordRequest, db: Session = Depends(get_db)) -> None:
    token_hash = hash_token(payload.token)
    registro = db.scalar(
        select(TokenRecuperacionPassword).where(TokenRecuperacionPassword.token_hash == token_hash)
    )
    ahora = datetime.now(timezone.utc)
    valido = registro is not None and registro.usado_en is None and registro.expira_en > ahora
    if not valido:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "El link de recuperación es inválido o expiró.")

    cliente = db.get(Cliente, registro.cliente_id)
    if cliente is None:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "El link de recuperación es inválido o expiró.")

    cliente.hashed_password = hash_password(payload.password)
    registro.usado_en = ahora
    db.add_all([cliente, registro])
    db.commit()


@router.get("/me", response_model=ClienteResponse)
def me(cliente: Cliente = Depends(get_current_cliente)) -> ClienteResponse:
    return ClienteResponse.from_model(cliente)


@router.patch("/me", response_model=ClienteResponse)
def actualizar_perfil(
    payload: ActualizarPerfilClienteRequest,
    cliente: Cliente = Depends(get_current_cliente),
    db: Session = Depends(get_db),
) -> ClienteResponse:
    cliente.nombre = payload.nombre
    cliente.telefono = payload.telefono
    cliente.direccion = payload.direccion
    db.add(cliente)
    db.commit()
    db.refresh(cliente)
    return ClienteResponse.from_model(cliente)


@router.post("/push-subscription", status_code=status.HTTP_204_NO_CONTENT)
def guardar_push_subscription(
    payload: PushSubscriptionRequest,
    cliente: Cliente = Depends(get_current_cliente),
    db: Session = Depends(get_db),
) -> None:
    """Guarda (o reactiva/actualiza) la suscripción push del navegador del
    cliente. El `endpoint` es único por navegador/dispositivo, así que si ya
    existe (p. ej. el cliente volvió a activar las notificaciones) se
    actualizan sus llaves y se reactiva en vez de duplicarla."""
    existente = db.scalar(
        select(PushSubscription).where(PushSubscription.endpoint == payload.endpoint)
    )
    if existente is not None:
        existente.cliente_id = cliente.id
        existente.p256dh = payload.keys.p256dh
        existente.auth = payload.keys.auth
        existente.activo = True
        db.add(existente)
    else:
        db.add(
            PushSubscription(
                cliente_id=cliente.id,
                endpoint=payload.endpoint,
                p256dh=payload.keys.p256dh,
                auth=payload.keys.auth,
            )
        )
    db.commit()


@router.delete("/push-subscription", status_code=status.HTTP_204_NO_CONTENT)
def eliminar_push_subscription(
    payload: PushSubscriptionDeleteRequest,
    cliente: Cliente = Depends(get_current_cliente),
    db: Session = Depends(get_db),
) -> None:
    existente = db.scalar(
        select(PushSubscription).where(
            PushSubscription.endpoint == payload.endpoint, PushSubscription.cliente_id == cliente.id
        )
    )
    if existente is not None:
        existente.activo = False
        db.add(existente)
        db.commit()


@router.get("/me/referidos", response_model=MisReferidosResponse)
def mis_referidos(
    cliente: Cliente = Depends(get_current_cliente), db: Session = Depends(get_db)
) -> MisReferidosResponse:
    """Clientes que se registraron usando mi código, y en cuántos de ellos
    ya se aplicó el 5% de descuento por referido (su primera compra)."""
    referidos_db = db.scalars(
        select(Cliente).where(Cliente.referido_por_id == cliente.id).order_by(Cliente.created_at.desc())
    ).all()
    descuentos = {
        d.referido_id: d
        for d in db.scalars(select(ReferidoDescuento).where(ReferidoDescuento.referidor_id == cliente.id))
    }
    pedidos_por_id = {
        p.id: p.referencia
        for p in db.scalars(
            select(Pedido).where(Pedido.id.in_([d.pedido_id for d in descuentos.values()]))
        )
    }
    referidos = [
        ReferidoResponse(
            nombre=r.nombre,
            email=r.email,
            creadoEn=r.created_at,
            descuentoAplicado=r.id in descuentos,
            pedidoReferencia=pedidos_por_id.get(descuentos[r.id].pedido_id) if r.id in descuentos else None,
        )
        for r in referidos_db
    ]
    return MisReferidosResponse(
        codigoReferido=cliente.codigo_referido,
        referidos=referidos,
        descuentosAplicados=len(descuentos),
    )


@router.get("/verificar-email", response_model=VerificarEmailResponse)
def verificar_email(token: str, db: Session = Depends(get_db)) -> VerificarEmailResponse:
    cliente = db.scalar(select(Cliente).where(Cliente.token_verificacion_hash == _hash_token(token)))
    if cliente is None:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "El link de verificación no es válido.")
    if cliente.email_verificado:
        return VerificarEmailResponse(mensaje="Tu correo ya estaba verificado.")
    expira = cliente.token_verificacion_expira
    if expira is None or expira < datetime.now(timezone.utc):
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "El link de verificación venció. Pide uno nuevo desde tu cuenta."
        )

    cliente.email_verificado = True
    cliente.token_verificacion_hash = None
    cliente.token_verificacion_expira = None
    db.add(cliente)
    db.commit()
    return VerificarEmailResponse(mensaje="¡Tu correo quedó verificado!")


@router.post("/reenviar-verificacion", response_model=ReenviarVerificacionResponse)
def reenviar_verificacion(
    request: Request,
    cliente: Cliente = Depends(get_current_cliente),
    db: Session = Depends(get_db),
) -> ReenviarVerificacionResponse:
    if cliente.email_verificado:
        return ReenviarVerificacionResponse(mensaje="Tu correo ya está verificado.")

    reenvio_verificacion_limiter.consumir(client_ip(request))
    token = _emitir_token_verificacion(cliente)
    db.add(cliente)
    db.commit()
    _enviar_email_verificacion(cliente, token)

    # Sin RESEND_API_KEY configurada el email solo se loguea: se devuelve el
    # token para poder probar el flujo completo sin depender de correo real
    # (mismo patrón que recuperar contraseña).
    token_prueba = token if not settings.resend_api_key else None
    return ReenviarVerificacionResponse(
        mensaje="Te reenviamos el correo de verificación.", token=token_prueba
    )


@router.get(
    "",
    response_model=list[ClienteResponse],
    dependencies=[Depends(require_roles(RoleName.SUPERADMIN, RoleName.COMERCIAL, RoleName.CRM))],
)
def listar(db: Session = Depends(get_db)) -> list[ClienteResponse]:
    clientes = db.scalars(select(Cliente).order_by(Cliente.created_at.desc())).all()
    return [ClienteResponse.from_model(c) for c in clientes]


@router.get(
    "/{cliente_id}",
    response_model=ClienteResponse,
    dependencies=[Depends(require_roles(RoleName.SUPERADMIN, RoleName.COMERCIAL, RoleName.CRM))],
)
def obtener(cliente_id: str, db: Session = Depends(get_db)) -> ClienteResponse:
    try:
        cliente = db.get(Cliente, uuid.UUID(cliente_id))
    except ValueError:
        cliente = None
    if cliente is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Cliente no encontrado.")
    return ClienteResponse.from_model(cliente)
