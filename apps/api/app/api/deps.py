import uuid

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import decode_access_token
from app.db.base import get_db
from app.models.comercial import Cliente
from app.models.rbac import RoleName, User

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login", auto_error=False)


def get_current_user(
    token: str | None = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    if token is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Credenciales inválidas")
    try:
        payload = decode_access_token(token)
        if payload.get("type", "staff") != "staff":
            raise ValueError("token no es de staff")
        user_id = uuid.UUID(payload["sub"])
    except (ValueError, KeyError) as exc:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Credenciales inválidas") from exc

    user = db.scalar(select(User).where(User.id == user_id))
    if user is None or not user.is_active:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Usuario inválido o inactivo")
    return user


def require_roles(*allowed: RoleName):
    allowed_values = {role.value for role in allowed}

    def _check(user: User = Depends(get_current_user)) -> User:
        if not allowed_values.intersection(user.role_names):
            raise HTTPException(status.HTTP_403_FORBIDDEN, "No tienes permiso para esta acción")
        return user

    return _check


def get_current_cliente(
    token: str | None = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> Cliente:
    if token is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Credenciales inválidas")
    try:
        payload = decode_access_token(token)
        if payload.get("type") != "cliente":
            raise ValueError("token no es de cliente")
        cliente_id = uuid.UUID(payload["sub"])
    except (ValueError, KeyError) as exc:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Credenciales inválidas") from exc

    cliente = db.scalar(select(Cliente).where(Cliente.id == cliente_id))
    if cliente is None or not cliente.is_active:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Cuenta inválida o inactiva")
    return cliente


def get_current_cliente_opcional(
    token: str | None = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> Cliente | None:
    """Igual que get_current_cliente pero sin exigir login: para endpoints
    públicos (p. ej. preguntas de producto) que quieren asociar la pregunta
    al cliente autenticado cuando lo hay, sin bloquear a quien no tiene cuenta."""
    if token is None:
        return None
    try:
        payload = decode_access_token(token)
        if payload.get("type") != "cliente":
            return None
        cliente_id = uuid.UUID(payload["sub"])
    except (ValueError, KeyError):
        return None

    cliente = db.scalar(select(Cliente).where(Cliente.id == cliente_id))
    if cliente is None or not cliente.is_active:
        return None
    return cliente


class Principal:
    """Une un User (staff) o un Cliente autenticado para endpoints como
    GET /pedidos/{id}, a los que acceden tanto el equipo interno como el
    cliente dueño del pedido."""

    def __init__(self, user: User | None = None, cliente: Cliente | None = None) -> None:
        self.user = user
        self.cliente = cliente

    @property
    def es_staff(self) -> bool:
        return self.user is not None


def get_current_principal(
    token: str | None = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> Principal:
    if token is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Credenciales inválidas")
    try:
        payload = decode_access_token(token)
        subject = uuid.UUID(payload["sub"])
    except (ValueError, KeyError) as exc:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Credenciales inválidas") from exc

    if payload.get("type") == "cliente":
        cliente = db.scalar(select(Cliente).where(Cliente.id == subject))
        if cliente is None or not cliente.is_active:
            raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Cuenta inválida o inactiva")
        return Principal(cliente=cliente)

    user = db.scalar(select(User).where(User.id == subject))
    if user is None or not user.is_active:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Usuario inválido o inactivo")
    return Principal(user=user)
