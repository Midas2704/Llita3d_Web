from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.db.base import get_db
from app.models.rbac import RoleName, User

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/users", dependencies=[Depends(require_roles(RoleName.SUPERADMIN))])
def list_users(db: Session = Depends(get_db)) -> list[dict]:
    """Solo SUPERADMIN. Ejemplo de endpoint protegido por rol para E01."""
    users = db.scalars(select(User)).all()
    return [
        {"id": str(u.id), "email": u.email, "full_name": u.full_name, "roles": u.role_names}
        for u in users
    ]
