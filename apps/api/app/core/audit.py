from sqlalchemy.orm import Session

from app.models.audit import AuditLog
from app.models.rbac import User


def registrar_auditoria(
    db: Session,
    *,
    actor: User,
    accion: str,
    entidad: str = "",
    entidad_id: str = "",
    detalle: str = "",
    ip: str = "",
) -> None:
    """Agrega un registro a la bitácora de seguridad. No hace commit: el
    llamador decide si lo hace junto con el resto de su transacción."""
    db.add(
        AuditLog(
            actor_id=actor.id,
            actor_email=actor.email,
            accion=accion,
            entidad=entidad,
            entidad_id=entidad_id,
            detalle=detalle,
            ip=ip,
        )
    )
