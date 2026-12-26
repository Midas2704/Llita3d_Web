import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import Principal, get_current_principal, require_roles
from app.db.base import get_db
from app.models.comercial import Cliente, Pedido
from app.models.logistica import Envio, TarifaEnvio
from app.models.rbac import RoleName
from app.schemas.logistica import (
    ActualizarEnvioRequest,
    ActualizarTarifaEnvioRequest,
    CrearTarifaEnvioRequest,
    EnvioResponse,
    TarifaEnvioResponse,
)
from app.services.email import enviar_envio_en_camino
from app.services.whatsapp import enviar_whatsapp_envio_en_camino

router = APIRouter(prefix="/logistica", tags=["logistica"])
router_envios = APIRouter(prefix="/envios", tags=["logistica"])

ROLES_LOGISTICA = (RoleName.SUPERADMIN, RoleName.COMERCIAL, RoleName.LOGISTICA)


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


@router.get(
    "/envios", response_model=list[EnvioResponse], dependencies=[Depends(require_roles(*ROLES_LOGISTICA))]
)
def listar(db: Session = Depends(get_db)) -> list[EnvioResponse]:
    envios = db.scalars(select(Envio).order_by(Envio.created_at.desc())).all()
    return [EnvioResponse.from_model(e) for e in envios]


@router.get(
    "/envios/{envio_id}",
    response_model=EnvioResponse,
    dependencies=[Depends(require_roles(*ROLES_LOGISTICA))],
)
def obtener(envio_id: str, db: Session = Depends(get_db)) -> EnvioResponse:
    try:
        id_valido = uuid.UUID(envio_id)
    except ValueError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Envío no encontrado.") from exc
    envio = db.get(Envio, id_valido)
    if envio is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Envío no encontrado.")
    return EnvioResponse.from_model(envio)


@router.get("/envios/pedido/{pedido_id}", response_model=EnvioResponse | None)
def obtener_de_pedido(
    pedido_id: str, principal: Principal = Depends(get_current_principal), db: Session = Depends(get_db)
) -> EnvioResponse | None:
    """Staff con rol de logística, o el cliente dueño del pedido (vista de
    seguimiento en /mi-cuenta/pedidos/[id]), pueden ver el envío de un pedido."""
    try:
        pid = uuid.UUID(pedido_id)
    except ValueError:
        return None

    if principal.cliente is not None:
        pedido = db.get(Pedido, pid)
        if pedido is None or pedido.cliente_id != principal.cliente.id:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Pedido no encontrado.")
    elif not set(RoleName(r) for r in principal.user.role_names) & set(ROLES_LOGISTICA):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "No tienes permiso para esta acción")

    envio = db.scalar(select(Envio).where(Envio.pedido_id == pid))
    return EnvioResponse.from_model(envio) if envio else None


@router.patch(
    "/envios/pedido/{pedido_id}",
    response_model=EnvioResponse,
    dependencies=[Depends(require_roles(*ROLES_LOGISTICA))],
)
def actualizar_de_pedido(
    pedido_id: str, payload: ActualizarEnvioRequest, db: Session = Depends(get_db)
) -> EnvioResponse:
    try:
        pid = uuid.UUID(pedido_id)
    except ValueError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pedido no encontrado.") from exc
    pedido = db.get(Pedido, pid)
    if pedido is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pedido no encontrado.")

    envio = db.scalar(select(Envio).where(Envio.pedido_id == pid))
    ahora = _now_iso()
    paso_a_en_camino = False

    if envio is None:
        estado_inicial = payload.estado or "PREPARANDO"
        envio = Envio(
            pedido_id=pid,
            pedido_referencia=pedido.referencia,
            transportista=payload.transportista,
            tracking=payload.tracking,
            estado=estado_inicial,
            historial=[{"estado": estado_inicial, "fecha": ahora, "nota": payload.nota or None}],
        )
        db.add(envio)
        paso_a_en_camino = estado_inicial == "EN_CAMINO"
    else:
        if payload.transportista is not None:
            envio.transportista = payload.transportista
        if payload.tracking is not None:
            envio.tracking = payload.tracking
        if payload.estado is not None and payload.estado != envio.estado:
            paso_a_en_camino = payload.estado == "EN_CAMINO"
            envio.estado = payload.estado
            envio.historial = [
                *envio.historial,
                {"estado": payload.estado, "fecha": ahora, "nota": payload.nota or None},
            ]

    db.commit()
    db.refresh(envio)

    if paso_a_en_camino:
        cliente = db.get(Cliente, pedido.cliente_id)
        if cliente is not None:
            enviar_envio_en_camino(
                cliente.email,
                cliente.nombre,
                pedido.referencia,
                envio.transportista,
                envio.tracking,
                str(pedido.token_tracking),
            )
            enviar_whatsapp_envio_en_camino(
                cliente.telefono, cliente.nombre, pedido.referencia, envio.transportista, envio.tracking
            )

    return EnvioResponse.from_model(envio)


# --- Tarifas de envío por región (/admin/logistica/tarifas) ---

ROLES_TARIFAS = (RoleName.SUPERADMIN, RoleName.LOGISTICA)


@router_envios.get(
    "/tarifas",
    response_model=list[TarifaEnvioResponse],
    dependencies=[Depends(require_roles(*ROLES_TARIFAS))],
)
def listar_tarifas(db: Session = Depends(get_db)) -> list[TarifaEnvioResponse]:
    tarifas = db.scalars(select(TarifaEnvio).order_by(TarifaEnvio.region)).all()
    return [TarifaEnvioResponse.from_model(t) for t in tarifas]


@router_envios.post(
    "/tarifas",
    response_model=TarifaEnvioResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(*ROLES_TARIFAS))],
)
def crear_tarifa(payload: CrearTarifaEnvioRequest, db: Session = Depends(get_db)) -> TarifaEnvioResponse:
    tarifa = TarifaEnvio(region=payload.region, precio=payload.precio, activa=payload.activa)
    db.add(tarifa)
    db.commit()
    db.refresh(tarifa)
    return TarifaEnvioResponse.from_model(tarifa)


@router_envios.put(
    "/tarifas/{tarifa_id}",
    response_model=TarifaEnvioResponse,
    dependencies=[Depends(require_roles(*ROLES_TARIFAS))],
)
def actualizar_tarifa(
    tarifa_id: str, payload: ActualizarTarifaEnvioRequest, db: Session = Depends(get_db)
) -> TarifaEnvioResponse:
    try:
        tid = uuid.UUID(tarifa_id)
    except ValueError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Tarifa no encontrada.") from exc
    tarifa = db.get(TarifaEnvio, tid)
    if tarifa is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Tarifa no encontrada.")
    datos = payload.model_dump(exclude_unset=True)
    for campo, valor in datos.items():
        setattr(tarifa, campo, valor)
    db.commit()
    db.refresh(tarifa)
    return TarifaEnvioResponse.from_model(tarifa)


@router_envios.delete(
    "/tarifas/{tarifa_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_roles(*ROLES_TARIFAS))],
)
def eliminar_tarifa(tarifa_id: str, db: Session = Depends(get_db)) -> None:
    try:
        tid = uuid.UUID(tarifa_id)
    except ValueError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Tarifa no encontrada.") from exc
    tarifa = db.get(TarifaEnvio, tid)
    if tarifa is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Tarifa no encontrada.")
    db.delete(tarifa)
    db.commit()


@router_envios.get("/tarifas-activas", response_model=list[TarifaEnvioResponse])
def listar_tarifas_activas(db: Session = Depends(get_db)) -> list[TarifaEnvioResponse]:
    """Sin restricción de rol: el checkout del cliente (/mi-cuenta) la usa
    para armar el selector de región de envío."""
    tarifas = db.scalars(
        select(TarifaEnvio).where(TarifaEnvio.activa.is_(True)).order_by(TarifaEnvio.region)
    ).all()
    return [TarifaEnvioResponse.from_model(t) for t in tarifas]
