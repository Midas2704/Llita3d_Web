import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.api.deps import require_roles
from app.db.base import get_db
from app.models.comercial import RetiroAgendado
from app.models.rbac import RoleName
from app.schemas.comercial import ActualizarRetiroRequest, RetiroAgendadoResponse

router = APIRouter(prefix="/retiros", tags=["retiros"])

ROLES_AGENDA = (RoleName.SUPERADMIN, RoleName.COMERCIAL)


class RetiroAgendaResponse(RetiroAgendadoResponse):
    pedidoId: str
    pedidoReferencia: str
    productoNombre: str


def _con_pedido(retiro: RetiroAgendado) -> RetiroAgendaResponse:
    base = RetiroAgendadoResponse.from_model(retiro)
    return RetiroAgendaResponse(
        **base.model_dump(),
        pedidoId=str(retiro.pedido_id),
        pedidoReferencia=retiro.pedido.referencia,
        productoNombre=retiro.pedido.producto_nombre,
    )


@router.get(
    "", response_model=list[RetiroAgendaResponse], dependencies=[Depends(require_roles(*ROLES_AGENDA))]
)
def listar(db: Session = Depends(get_db)) -> list[RetiroAgendaResponse]:
    """Agenda completa de retiros (la vista /admin/agenda filtra por semana
    en el frontend, no hace falta paginar: el volumen de retiros agendados a
    la vez es bajo)."""
    retiros = db.scalars(
        select(RetiroAgendado)
        .options(joinedload(RetiroAgendado.pedido))
        .order_by(RetiroAgendado.fecha_retiro, RetiroAgendado.hora_retiro)
    ).all()
    return [_con_pedido(r) for r in retiros]


@router.put(
    "/{retiro_id}", response_model=RetiroAgendaResponse, dependencies=[Depends(require_roles(*ROLES_AGENDA))]
)
def actualizar(
    retiro_id: str, payload: ActualizarRetiroRequest, db: Session = Depends(get_db)
) -> RetiroAgendaResponse:
    try:
        rid = uuid.UUID(retiro_id)
    except ValueError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Retiro no encontrado.") from exc
    retiro = db.scalar(
        select(RetiroAgendado).options(joinedload(RetiroAgendado.pedido)).where(RetiroAgendado.id == rid)
    )
    if retiro is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Retiro no encontrado.")

    datos = payload.model_dump(exclude_unset=True)
    reagendado = "fechaRetiro" in datos or "horaRetiro" in datos
    if "fechaRetiro" in datos:
        retiro.fecha_retiro = datos["fechaRetiro"]
    if "horaRetiro" in datos:
        retiro.hora_retiro = datos["horaRetiro"]
    if "confirmado" in datos:
        retiro.confirmado = datos["confirmado"]
    elif reagendado:
        # Reagendar (staff mueve fecha/hora) deja la confirmación pendiente
        # de nuevo, salvo que el mismo request ya la haya fijado explícitamente.
        retiro.confirmado = False

    db.commit()
    db.refresh(retiro)
    return _con_pedido(retiro)
