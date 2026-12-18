from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.audit import registrar_auditoria
from app.core.rate_limit import client_ip, login_limiter
from app.core.security import create_access_token, verify_password
from app.db.base import get_db
from app.models.rbac import User
from app.schemas.auth import LoginRequest, MeResponse, TokenResponse

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)) -> TokenResponse:
    ip = client_ip(request)
    login_limiter.verificar(ip)

    user = db.scalar(select(User).where(User.email == payload.email))
    if user is None or not user.is_active or not verify_password(payload.password, user.hashed_password):
        login_limiter.registrar_fallo(ip)
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Email o contraseña incorrectos")

    login_limiter.registrar_exito(ip)
    registrar_auditoria(db, actor=user, accion="LOGIN", entidad="User", entidad_id=str(user.id), ip=ip)
    db.commit()

    token = create_access_token(subject=str(user.id), roles=user.role_names)
    return TokenResponse(access_token=token)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    registrar_auditoria(
        db,
        actor=current_user,
        accion="LOGOUT",
        entidad="User",
        entidad_id=str(current_user.id),
        ip=client_ip(request),
    )
    db.commit()


@router.get("/me", response_model=MeResponse)
def me(current_user: User = Depends(get_current_user)) -> MeResponse:
    return MeResponse(
        id=str(current_user.id),
        email=current_user.email,
        full_name=current_user.full_name,
        roles=current_user.role_names,
    )
