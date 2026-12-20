import uuid

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_cliente, require_roles
from app.core.rate_limit import client_ip, login_limiter
from app.core.security import create_access_token, hash_password, verify_password
from app.db.base import get_db
from app.models.comercial import Cliente
from app.models.rbac import RoleName
from app.schemas.comercial import (
    ActualizarPerfilClienteRequest,
    ClienteConTokenResponse,
    ClienteResponse,
    LoginClienteRequest,
    RegistroClienteRequest,
)
from app.services.email import enviar_bienvenida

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
    enviar_bienvenida(cliente.email, cliente.nombre)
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
