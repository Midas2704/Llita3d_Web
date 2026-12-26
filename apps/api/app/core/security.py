import hashlib
import secrets
from datetime import datetime, timedelta, timezone

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from jose import JWTError, jwt

from app.core.config import settings

_hasher = PasswordHasher()


def generar_token_recuperacion() -> str:
    """Token de un solo uso enviado al cliente (URL de recuperación)."""
    return secrets.token_urlsafe(32)


def hash_token(token: str) -> str:
    """Hash determinístico (no reversible) para guardar en la base de datos
    en vez del token en texto plano. No usa argon2 porque el token ya es
    aleatorio de alta entropía: no hace falta un hash costoso para evitar
    fuerza bruta, solo evitar que una fuga de la tabla exponga el token."""
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def hash_password(raw_password: str) -> str:
    return _hasher.hash(raw_password)


def verify_password(raw_password: str, hashed_password: str) -> bool:
    try:
        return _hasher.verify(hashed_password, raw_password)
    except VerifyMismatchError:
        return False


def create_access_token(
    subject: str,
    roles: list[str] | None = None,
    token_type: str = "staff",
    extra_claims: dict | None = None,
) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=settings.jwt_expire_minutes)
    payload = {"sub": subject, "roles": roles or [], "type": token_type, "exp": expire}
    if extra_claims:
        payload.update(extra_claims)
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> dict:
    try:
        return jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
    except JWTError as exc:
        raise ValueError("Token inválido o expirado") from exc
