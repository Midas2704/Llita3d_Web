from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_cliente, require_roles
from app.core.audit import registrar_auditoria
from app.db.base import get_db
from app.models.comercial import Cliente
from app.models.fidelizacion import RecompensaTarjeta, TarjetaFidelizacion, TipoRecompensaFidelizacion
from app.models.rbac import RoleName, User
from app.schemas.fidelizacion import (
    ActualizarConfigFidelizacionRequest,
    AjustarSellosRequest,
    CanjearRecompensaRequest,
    ConfigFidelizacionResponse,
    MiTarjetaResponse,
    RecompensaResponse,
    SelloResponse,
    TarjetaAdminResponse,
)
from app.services.fidelizacion import obtener_config_fidelizacion

router = APIRouter(tags=["fidelizacion"])

ROLES_GESTION = (RoleName.SUPERADMIN, RoleName.COMERCIAL)


@router.get("/fidelizacion/mi-tarjeta", response_model=MiTarjetaResponse)
def mi_tarjeta(
    cliente: Cliente = Depends(get_current_cliente), db: Session = Depends(get_db)
) -> MiTarjetaResponse:
    tarjeta = db.scalar(select(TarjetaFidelizacion).where(TarjetaFidelizacion.cliente_id == cliente.id))
    if tarjeta is None:
        config = obtener_config_fidelizacion(db)
        return MiTarjetaResponse(
            tieneTarjeta=False,
            sellosActuales=0,
            sellosParaRecompensa=config.sellos_para_recompensa,
            recompensasGanadas=0,
            recompensasCanjeadas=0,
            sellos=[],
            recompensas=[],
        )
    return MiTarjetaResponse(
        tieneTarjeta=True,
        sellosActuales=tarjeta.sellos_actuales,
        sellosParaRecompensa=tarjeta.sellos_para_recompensa,
        recompensasGanadas=tarjeta.recompensas_ganadas,
        recompensasCanjeadas=tarjeta.recompensas_canjeadas,
        sellos=[SelloResponse.from_model(s) for s in tarjeta.sellos],
        recompensas=[RecompensaResponse.from_model(r) for r in tarjeta.recompensas],
    )


@router.get("/fidelizacion/config", response_model=ConfigFidelizacionResponse)
def config_publica(db: Session = Depends(get_db)) -> ConfigFidelizacionResponse:
    """Público: lo usa la home y /mi-cuenta para saber si el programa está
    activo antes de mostrar el widget/sección."""
    return ConfigFidelizacionResponse.from_model(obtener_config_fidelizacion(db))


@router.get(
    "/admin/fidelizacion/config",
    response_model=ConfigFidelizacionResponse,
    dependencies=[Depends(require_roles(*ROLES_GESTION))],
)
def obtener_config_admin(db: Session = Depends(get_db)) -> ConfigFidelizacionResponse:
    return ConfigFidelizacionResponse.from_model(obtener_config_fidelizacion(db))


@router.put(
    "/admin/fidelizacion/config",
    response_model=ConfigFidelizacionResponse,
    dependencies=[Depends(require_roles(*ROLES_GESTION))],
)
def actualizar_config(
    payload: ActualizarConfigFidelizacionRequest, db: Session = Depends(get_db)
) -> ConfigFidelizacionResponse:
    try:
        tipo = TipoRecompensaFidelizacion(payload.tipoRecompensa)
    except ValueError as exc:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Tipo de recompensa inválido.") from exc

    config = obtener_config_fidelizacion(db)
    config.activa = payload.activa
    config.sellos_para_recompensa = payload.sellosParaRecompensa
    config.tipo_recompensa = tipo
    config.descripcion_recompensa = payload.descripcionRecompensa
    config.mostrar_progreso_publico = payload.mostrarProgresoPublico
    db.commit()
    db.refresh(config)
    return ConfigFidelizacionResponse.from_model(config)


@router.get(
    "/admin/fidelizacion/tarjetas",
    response_model=list[TarjetaAdminResponse],
    dependencies=[Depends(require_roles(*ROLES_GESTION))],
)
def listar_tarjetas(
    con_recompensas_pendientes: bool = Query(default=False),
    db: Session = Depends(get_db),
) -> list[TarjetaAdminResponse]:
    stmt = (
        select(TarjetaFidelizacion, Cliente)
        .join(Cliente, Cliente.id == TarjetaFidelizacion.cliente_id)
        .order_by(TarjetaFidelizacion.actualizado_en.desc())
    )
    filas = db.execute(stmt).all()
    resultado = []
    for tarjeta, cliente in filas:
        pendientes = sum(1 for r in tarjeta.recompensas if not r.canjeada)
        if con_recompensas_pendientes and pendientes == 0:
            continue
        resultado.append(
            TarjetaAdminResponse(
                id=str(tarjeta.id),
                clienteId=str(cliente.id),
                clienteNombre=cliente.nombre,
                clienteEmail=cliente.email,
                sellosActuales=tarjeta.sellos_actuales,
                sellosParaRecompensa=tarjeta.sellos_para_recompensa,
                recompensasGanadas=tarjeta.recompensas_ganadas,
                recompensasCanjeadas=tarjeta.recompensas_canjeadas,
                recompensasPendientes=pendientes,
                activa=tarjeta.activa,
                creadoEn=tarjeta.creado_en,
            )
        )
    return resultado


def _obtener_tarjeta_o_404(db: Session, tarjeta_id: str) -> TarjetaFidelizacion:
    try:
        tarjeta = db.get(TarjetaFidelizacion, tarjeta_id)
    except Exception as exc:  # noqa: BLE001 - id con formato inválido
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Tarjeta no encontrada.") from exc
    if tarjeta is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Tarjeta no encontrada.")
    return tarjeta


@router.post(
    "/admin/fidelizacion/tarjetas/{tarjeta_id}/canjear-recompensa",
    response_model=TarjetaAdminResponse,
)
def canjear_recompensa(
    tarjeta_id: str,
    payload: CanjearRecompensaRequest,
    usuario: User = Depends(require_roles(*ROLES_GESTION)),
    db: Session = Depends(get_db),
) -> TarjetaAdminResponse:
    tarjeta = _obtener_tarjeta_o_404(db, tarjeta_id)
    recompensa = db.scalar(
        select(RecompensaTarjeta).where(
            RecompensaTarjeta.tarjeta_id == tarjeta.id,
            RecompensaTarjeta.numero_recompensa == payload.numeroRecompensa,
        )
    )
    if recompensa is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Recompensa no encontrada.")
    if recompensa.canjeada:
        raise HTTPException(status.HTTP_409_CONFLICT, "Esta recompensa ya fue canjeada.")

    recompensa.canjeada = True
    recompensa.canjeada_en = datetime.now(timezone.utc)
    tarjeta.recompensas_canjeadas += 1
    db.add(recompensa)
    db.add(tarjeta)
    db.commit()

    cliente = db.get(Cliente, tarjeta.cliente_id)
    email_cliente = cliente.email if cliente else tarjeta.cliente_id
    registrar_auditoria(
        db,
        actor=usuario,
        accion="FIDELIZACION_RECOMPENSA_CANJEADA",
        entidad="tarjeta_fidelizacion",
        entidad_id=str(tarjeta.id),
        detalle=f"Recompensa #{recompensa.numero_recompensa} de {email_cliente}",
    )
    db.commit()

    pendientes = sum(1 for r in tarjeta.recompensas if not r.canjeada)
    return TarjetaAdminResponse(
        id=str(tarjeta.id),
        clienteId=str(tarjeta.cliente_id),
        clienteNombre=cliente.nombre if cliente else "",
        clienteEmail=cliente.email if cliente else "",
        sellosActuales=tarjeta.sellos_actuales,
        sellosParaRecompensa=tarjeta.sellos_para_recompensa,
        recompensasGanadas=tarjeta.recompensas_ganadas,
        recompensasCanjeadas=tarjeta.recompensas_canjeadas,
        recompensasPendientes=pendientes,
        activa=tarjeta.activa,
        creadoEn=tarjeta.creado_en,
    )


@router.post(
    "/admin/fidelizacion/tarjetas/{tarjeta_id}/ajustar-sellos",
    response_model=TarjetaAdminResponse,
)
def ajustar_sellos(
    tarjeta_id: str,
    payload: AjustarSellosRequest,
    usuario: User = Depends(require_roles(RoleName.SUPERADMIN)),
    db: Session = Depends(get_db),
) -> TarjetaAdminResponse:
    tarjeta = _obtener_tarjeta_o_404(db, tarjeta_id)
    nuevo_valor = tarjeta.sellos_actuales + payload.delta
    if nuevo_valor < 0:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "El ajuste dejaría los sellos en negativo.")
    tarjeta.sellos_actuales = nuevo_valor
    db.add(tarjeta)
    db.commit()

    cliente = db.get(Cliente, tarjeta.cliente_id)
    email_cliente = cliente.email if cliente else tarjeta.cliente_id
    registrar_auditoria(
        db,
        actor=usuario,
        accion="FIDELIZACION_SELLOS_AJUSTADOS",
        entidad="tarjeta_fidelizacion",
        entidad_id=str(tarjeta.id),
        detalle=f"{payload.delta:+d} sellos a {email_cliente}: {payload.nota}",
    )
    db.commit()

    pendientes = sum(1 for r in tarjeta.recompensas if not r.canjeada)
    return TarjetaAdminResponse(
        id=str(tarjeta.id),
        clienteId=str(tarjeta.cliente_id),
        clienteNombre=cliente.nombre if cliente else "",
        clienteEmail=cliente.email if cliente else "",
        sellosActuales=tarjeta.sellos_actuales,
        sellosParaRecompensa=tarjeta.sellos_para_recompensa,
        recompensasGanadas=tarjeta.recompensas_ganadas,
        recompensasCanjeadas=tarjeta.recompensas_canjeadas,
        recompensasPendientes=pendientes,
        activa=tarjeta.activa,
        creadoEn=tarjeta.creado_en,
    )
