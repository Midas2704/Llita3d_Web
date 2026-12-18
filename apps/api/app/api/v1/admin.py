from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.audit import registrar_auditoria
from app.core.rate_limit import client_ip
from app.core.security import hash_password
from app.db.base import get_db
from app.models.audit import AuditLog
from app.models.rbac import Role, RoleName, User, UserRole

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/users", dependencies=[Depends(require_roles(RoleName.SUPERADMIN))])
def list_users(db: Session = Depends(get_db)) -> list[dict]:
    """Solo SUPERADMIN. Ejemplo de endpoint protegido por rol para E01."""
    users = db.scalars(select(User)).all()
    return [
        {"id": str(u.id), "email": u.email, "full_name": u.full_name, "roles": u.role_names}
        for u in users
    ]


class CrearStaffRequest(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=255)
    password: str = Field(min_length=8, max_length=255)
    role: RoleName


@router.post(
    "/users",
    status_code=status.HTTP_201_CREATED,
)
def crear_staff(
    payload: CrearStaffRequest,
    request: Request,
    actor: User = Depends(require_roles(RoleName.SUPERADMIN)),
    db: Session = Depends(get_db),
) -> dict:
    """Solo SUPERADMIN. Reemplaza las cuentas de staff hardcodeadas: crea una
    cuenta real de staff con un único rol de los 9 de RBAC."""
    if db.scalar(select(User).where(User.email == payload.email)) is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "Ya existe un usuario con ese correo.")

    role = db.scalar(select(Role).where(Role.name == payload.role))
    if role is None:
        raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, "Rol no sembrado en la base de datos.")

    user = User(
        email=payload.email,
        full_name=payload.full_name,
        hashed_password=hash_password(payload.password),
    )
    db.add(user)
    db.flush()
    db.add(UserRole(user_id=user.id, role_id=role.id))
    registrar_auditoria(
        db,
        actor=actor,
        accion="USUARIO_CREADO",
        entidad="User",
        entidad_id=str(user.id),
        detalle=f"{payload.email} ({payload.role.value})",
        ip=client_ip(request),
    )
    db.commit()
    return {
        "id": str(user.id),
        "email": user.email,
        "full_name": user.full_name,
        "roles": [payload.role.value],
    }


@router.get(
    "/audit-log",
    dependencies=[Depends(require_roles(RoleName.SUPERADMIN))],
)
def listar_audit_log(
    db: Session = Depends(get_db),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
) -> dict:
    """Solo SUPERADMIN. Bitácora de seguridad paginada (más reciente primero)."""
    total = db.scalar(select(func.count()).select_from(AuditLog)) or 0
    stmt = (
        select(AuditLog)
        .order_by(AuditLog.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    registros = db.scalars(stmt).all()
    return {
        "total": total,
        "page": page,
        "pageSize": page_size,
        "items": [
            {
                "id": str(r.id),
                "actorEmail": r.actor_email,
                "accion": r.accion,
                "entidad": r.entidad,
                "entidadId": r.entidad_id,
                "detalle": r.detalle,
                "ip": r.ip,
                "creadoEn": r.created_at.isoformat(),
            }
            for r in registros
        ],
    }
