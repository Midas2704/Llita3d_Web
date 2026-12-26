import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.api.deps import require_roles
from app.db.base import get_db
from app.models.comercial import Cliente, TierCliente
from app.models.rbac import RoleName, User
from app.schemas.comercial import (
    ActualizarTierRequest,
    AsignarTierClienteRequest,
    ClienteResponse,
    CrearTierRequest,
    TierClienteResponse,
)

router = APIRouter(tags=["tiers"])

ROLES_TIERS = (RoleName.SUPERADMIN,)
ROLES_ASIGNAR_TIER = (RoleName.SUPERADMIN, RoleName.CRM)


def _obtener_tier_o_404(db: Session, tier_id: str) -> TierCliente:
    try:
        tier = db.get(TierCliente, uuid.UUID(tier_id))
    except ValueError:
        tier = None
    if tier is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Tier no encontrado.")
    return tier


def _obtener_cliente_o_404(db: Session, cliente_id: str) -> Cliente:
    try:
        cliente = db.scalar(
            select(Cliente).options(joinedload(Cliente.tier)).where(Cliente.id == uuid.UUID(cliente_id))
        )
    except ValueError:
        cliente = None
    if cliente is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Cliente no encontrado.")
    return cliente


@router.get("/tiers", response_model=list[TierClienteResponse])
def listar_publico(db: Session = Depends(get_db)) -> list[TierClienteResponse]:
    tiers = db.scalars(
        select(TierCliente).where(TierCliente.activo.is_(True)).order_by(TierCliente.orden)
    ).all()
    return [TierClienteResponse.from_model(t) for t in tiers]


@router.get(
    "/admin/tiers",
    response_model=list[TierClienteResponse],
    # CRM también puede leer la lista (la necesita para el selector al
    # asignar tier a un cliente), aunque solo SUPERADMIN puede gestionarlos.
    dependencies=[Depends(require_roles(*ROLES_ASIGNAR_TIER))],
)
def listar_admin(db: Session = Depends(get_db)) -> list[TierClienteResponse]:
    tiers = db.scalars(select(TierCliente).order_by(TierCliente.orden)).all()
    return [TierClienteResponse.from_model(t) for t in tiers]


@router.post(
    "/admin/tiers",
    response_model=TierClienteResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(*ROLES_TIERS))],
)
def crear(payload: CrearTierRequest, db: Session = Depends(get_db)) -> TierClienteResponse:
    tier = TierCliente(
        nombre=payload.nombre,
        descuento_porcentaje=payload.descuentoPorcentaje,
        descripcion=payload.descripcion,
        color_badge=payload.colorBadge,
        activo=payload.activo,
        orden=payload.orden,
    )
    db.add(tier)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "Ya existe un tier con ese nombre.")
    db.refresh(tier)
    return TierClienteResponse.from_model(tier)


@router.put(
    "/admin/tiers/{tier_id}",
    response_model=TierClienteResponse,
    dependencies=[Depends(require_roles(*ROLES_TIERS))],
)
def actualizar(
    tier_id: str, payload: ActualizarTierRequest, db: Session = Depends(get_db)
) -> TierClienteResponse:
    tier = _obtener_tier_o_404(db, tier_id)
    tier.nombre = payload.nombre
    tier.descuento_porcentaje = payload.descuentoPorcentaje
    tier.descripcion = payload.descripcion
    tier.color_badge = payload.colorBadge
    tier.activo = payload.activo
    tier.orden = payload.orden
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "Ya existe un tier con ese nombre.")
    db.refresh(tier)
    return TierClienteResponse.from_model(tier)


@router.delete(
    "/admin/tiers/{tier_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_roles(*ROLES_TIERS))],
)
def eliminar(tier_id: str, db: Session = Depends(get_db)) -> None:
    tier = _obtener_tier_o_404(db, tier_id)
    # No se borra si hay clientes asignados: se desactiva en su lugar desde
    # el PUT (activo=false) para no dejar clientes con un tier_id huérfano.
    en_uso = db.scalar(select(Cliente.id).where(Cliente.tier_id == tier.id).limit(1))
    if en_uso is not None:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Hay clientes con este tier asignado. Desactívalo en vez de eliminarlo.",
        )
    db.delete(tier)
    db.commit()


@router.put(
    "/admin/clientes/{cliente_id}/tier",
    response_model=ClienteResponse,
)
def asignar_tier_cliente(
    cliente_id: str,
    payload: AsignarTierClienteRequest,
    actor: User = Depends(require_roles(*ROLES_ASIGNAR_TIER)),
    db: Session = Depends(get_db),
) -> ClienteResponse:
    cliente = _obtener_cliente_o_404(db, cliente_id)

    tier_nuevo = None
    if payload.tierId is not None:
        tier_nuevo = _obtener_tier_o_404(db, payload.tierId)

    cambio = (
        cliente.tier_id != (tier_nuevo.id if tier_nuevo else None)
        or cliente.descuento_personalizado_pct != payload.descuentoPersonalizadoPct
    )
    cliente.tier_id = tier_nuevo.id if tier_nuevo else None
    cliente.descuento_personalizado_pct = payload.descuentoPersonalizadoPct
    if payload.nombreOrganizacion is not None:
        cliente.nombre_organizacion = payload.nombreOrganizacion

    if cambio:
        historial = list(cliente.tier_historial or [])
        historial.append(
            {
                "fecha": datetime.now(timezone.utc).isoformat(),
                "tierNombre": tier_nuevo.nombre if tier_nuevo else "Normal",
                "descuentoPersonalizadoPct": payload.descuentoPersonalizadoPct,
                "actor": actor.email,
            }
        )
        cliente.tier_historial = historial

    db.add(cliente)
    db.commit()
    db.refresh(cliente)
    return ClienteResponse.from_model(cliente)
