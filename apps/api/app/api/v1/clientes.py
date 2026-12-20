import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_cliente, require_roles
from app.core.config import settings
from app.core.email import enviar_email
from app.core.rate_limit import client_ip, login_limiter, recuperacion_password_limiter
from app.core.security import (
    create_access_token,
    generar_token_recuperacion,
    hash_password,
    hash_token,
    verify_password,
)
from app.db.base import get_db
from app.models.comercial import Cliente, TokenRecuperacionPassword
from app.models.rbac import RoleName
from app.schemas.comercial import (
    ActualizarPerfilClienteRequest,
    ClienteConTokenResponse,
    ClienteResponse,
    LoginClienteRequest,
    NuevaPasswordRequest,
    RecuperarPasswordRequest,
    RecuperarPasswordResponse,
    RegistroClienteRequest,
)

TTL_TOKEN_RECUPERACION = timedelta(hours=1)

router = APIRouter(prefix="/clientes", tags=["clientes"])


def _token_para(cliente: Cliente) -> str:
    return create_access_token(
        subject=str(cliente.id),
        token_type="cliente",
        extra_claims={"email": cliente.email, "nombre": cliente.nombre},
    )


@router.post("/registro", response_model=ClienteConTokenResponse, status_code=status.HTTP_201_CREATED)
def registro(payload: RegistroClienteRequest, db: Session = Depends(get_db)) -> ClienteConTokenResponse:
    existente = db.scalar(select(Cliente).where(Cliente.email == payload.email))
    if existente is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "Ya existe una cuenta con ese correo.")

    cliente = Cliente(
        nombre=payload.nombre,
        email=payload.email,
        hashed_password=hash_password(payload.password),
        telefono=payload.telefono,
    )
    db.add(cliente)
    db.commit()
    db.refresh(cliente)
    return ClienteConTokenResponse(
        cliente=ClienteResponse.from_model(cliente), access_token=_token_para(cliente)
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
    enviado = enviar_email(
        cliente.email,
        "Recupera tu contraseña — Llita 3D",
        f"Hola {cliente.nombre},\n\n"
        "Recibimos una solicitud para restablecer tu contraseña. Si fuiste tú, "
        f"entra a este link (válido por 1 hora):\n{link}\n\n"
        "Si no fuiste tú, ignora este correo.",
    )
    if enviado:
        return RecuperarPasswordResponse(mensaje=mensaje)
    # Sin proveedor de email configurado (desarrollo/pruebas): se devuelve el
    # token para poder probar el flujo completo sin un servidor SMTP real.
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
