from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.base import get_db
from app.models.rbac import User
from app.schemas.push import RegistrarPushTokenRequest
from app.services.push import registrar_token

router = APIRouter(prefix="/push", tags=["push"])


@router.post("/registrar", status_code=status.HTTP_204_NO_CONTENT)
def registrar(
    payload: RegistrarPushTokenRequest,
    actor: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    """La app móvil (apps/mobile/) llama esto al iniciar sesión para que el
    staff reciba notificaciones de pedidos nuevos y pagos confirmados."""
    registrar_token(db, actor.id, payload.token, payload.plataforma)
