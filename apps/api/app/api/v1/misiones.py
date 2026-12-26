import secrets
import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_cliente, require_roles
from app.db.base import get_db
from app.models.comercial import Cliente
from app.models.misiones import (
    EstadoMisionCompletada,
    Mision,
    MisionCompletada,
    RecompensaMisionTipo,
    TipoMision,
)
from app.models.rbac import RoleName, User
from app.schemas.misiones import (
    ActualizarMisionRequest,
    CanjearRecompensaResponse,
    CrearMisionRequest,
    MisionCompletadaResponse,
    MisionDestacadaResponse,
    MisionDisponibleResponse,
    MisionResponse,
    ReclamarMisionRequest,
    RevisarMisionCompletadaRequest,
)
from app.services.misiones import _pedidos_pagados_cliente

router = APIRouter(tags=["misiones"])

ROLES_MISIONES = (RoleName.SUPERADMIN, RoleName.COMERCIAL, RoleName.MARKETING)


@router.get("/misiones/destacadas", response_model=list[MisionDestacadaResponse])
def listar_misiones_destacadas(db: Session = Depends(get_db)) -> list[MisionDestacadaResponse]:
    """Público (home): hasta 3 misiones activas para la sección "Gana
    recompensas", sin datos de cliente."""
    misiones = db.scalars(
        select(Mision).where(Mision.activo.is_(True)).order_by(Mision.created_at.desc()).limit(3)
    ).all()
    return [MisionDestacadaResponse.from_model(m) for m in misiones]


def _obtener_mision_o_404(db: Session, mision_id: str) -> Mision:
    try:
        id_valido = uuid.UUID(mision_id)
    except ValueError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Misión no encontrada.") from exc
    mision = db.get(Mision, id_valido)
    if mision is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Misión no encontrada.")
    return mision


def _obtener_completada_o_404(db: Session, completada_id: str) -> MisionCompletada:
    try:
        id_valido = uuid.UUID(completada_id)
    except ValueError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Misión completada no encontrada.") from exc
    completada = db.scalar(
        select(MisionCompletada)
        .options(joinedload(MisionCompletada.mision), joinedload(MisionCompletada.cliente))
        .where(MisionCompletada.id == id_valido)
    )
    if completada is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Misión completada no encontrada.")
    return completada


def _validar_payload_mision(payload: CrearMisionRequest) -> None:
    if payload.tipo == TipoMision.ACTIVIDAD:
        if payload.condicionTipo is None:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Falta el tipo de condición.")
        if payload.condicionTipo in ("PEDIDOS_EN_MES", "TOTAL_GASTADO_MES", "NTH_PEDIDO") and (
            payload.condicionValor is None
        ):
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Falta el valor de la condición.")
    else:
        if not payload.descripcionAccion:
            raise HTTPException(
                status.HTTP_422_UNPROCESSABLE_ENTITY, "Falta la descripción de la acción a realizar."
            )

    if payload.recompensaTipo in (RecompensaMisionTipo.DESCUENTO_PCT, RecompensaMisionTipo.PUNTOS) and (
        payload.recompensaValor is None
    ):
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Falta el valor de la recompensa.")
    if payload.recompensaTipo == RecompensaMisionTipo.REGALO_TEXTO and not payload.recompensaTexto:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Falta describir el regalo.")


def _aplicar_payload(mision: Mision, payload: CrearMisionRequest) -> None:
    mision.nombre = payload.nombre
    mision.descripcion = payload.descripcion
    mision.tipo = payload.tipo
    mision.activo = payload.activo
    mision.condicion_tipo = payload.condicionTipo if payload.tipo == TipoMision.ACTIVIDAD else None
    mision.condicion_valor = payload.condicionValor if payload.tipo == TipoMision.ACTIVIDAD else None
    mision.periodo_dias = payload.periodoDias if payload.tipo == TipoMision.ACTIVIDAD else None
    mision.descripcion_accion = payload.descripcionAccion if payload.tipo == TipoMision.RRSS else None
    mision.requiere_url = payload.requiereUrl
    mision.recompensa_tipo = payload.recompensaTipo
    mision.recompensa_valor = payload.recompensaValor
    mision.recompensa_texto = payload.recompensaTexto
    mision.usos_por_cliente = payload.usosPorCliente


# --- Admin: CRUD de misiones + revisión de reclamos RRSS ---


@router.get(
    "/admin/misiones",
    response_model=list[MisionResponse],
    dependencies=[Depends(require_roles(*ROLES_MISIONES))],
)
def listar_misiones_admin(db: Session = Depends(get_db)) -> list[MisionResponse]:
    misiones = db.scalars(select(Mision).order_by(Mision.created_at.desc())).all()
    return [MisionResponse.from_model(m) for m in misiones]


@router.post(
    "/admin/misiones",
    response_model=MisionResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(*ROLES_MISIONES))],
)
def crear_mision(payload: CrearMisionRequest, db: Session = Depends(get_db)) -> MisionResponse:
    _validar_payload_mision(payload)
    mision = Mision(recompensa_tipo=payload.recompensaTipo, tipo=payload.tipo)
    _aplicar_payload(mision, payload)
    db.add(mision)
    db.commit()
    db.refresh(mision)
    return MisionResponse.from_model(mision)


@router.put(
    "/admin/misiones/{mision_id}",
    response_model=MisionResponse,
    dependencies=[Depends(require_roles(*ROLES_MISIONES))],
)
def actualizar_mision(
    mision_id: str, payload: ActualizarMisionRequest, db: Session = Depends(get_db)
) -> MisionResponse:
    _validar_payload_mision(payload)
    mision = _obtener_mision_o_404(db, mision_id)
    _aplicar_payload(mision, payload)
    db.commit()
    db.refresh(mision)
    return MisionResponse.from_model(mision)


@router.delete(
    "/admin/misiones/{mision_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_roles(*ROLES_MISIONES))],
)
def eliminar_mision(mision_id: str, db: Session = Depends(get_db)) -> None:
    mision = _obtener_mision_o_404(db, mision_id)
    db.delete(mision)
    db.commit()


@router.get(
    "/admin/misiones/pendientes",
    response_model=list[MisionCompletadaResponse],
    dependencies=[Depends(require_roles(*ROLES_MISIONES))],
)
def listar_misiones_pendientes(db: Session = Depends(get_db)) -> list[MisionCompletadaResponse]:
    completadas = db.scalars(
        select(MisionCompletada)
        .options(joinedload(MisionCompletada.mision), joinedload(MisionCompletada.cliente))
        .where(MisionCompletada.estado == EstadoMisionCompletada.PENDIENTE)
        .order_by(MisionCompletada.creado_en.asc())
    ).all()
    return [MisionCompletadaResponse.from_model(c) for c in completadas]


@router.patch(
    "/admin/misiones/completadas/{completada_id}",
    response_model=MisionCompletadaResponse,
    dependencies=[Depends(require_roles(*ROLES_MISIONES))],
)
def revisar_mision_completada(
    completada_id: str,
    payload: RevisarMisionCompletadaRequest,
    actor: User = Depends(require_roles(*ROLES_MISIONES)),
    db: Session = Depends(get_db),
) -> MisionCompletadaResponse:
    completada = _obtener_completada_o_404(db, completada_id)
    if completada.estado != EstadoMisionCompletada.PENDIENTE:
        raise HTTPException(status.HTTP_409_CONFLICT, "Esta misión ya fue revisada.")
    completada.estado = (
        EstadoMisionCompletada.APROBADA if payload.aprobar else EstadoMisionCompletada.RECHAZADA
    )
    completada.nota_staff = payload.notaStaff
    completada.revisado_por_id = actor.id
    completada.revisado_en = datetime.now(timezone.utc)
    db.commit()
    db.refresh(completada)
    return MisionCompletadaResponse.from_model(completada)


# --- Cliente autenticado: ver misiones disponibles, reclamar, canjear ---


@router.get("/clientes/misiones", response_model=list[MisionDisponibleResponse])
def listar_misiones_cliente(
    cliente: Cliente = Depends(get_current_cliente), db: Session = Depends(get_db)
) -> list[MisionDisponibleResponse]:
    misiones = db.scalars(select(Mision).where(Mision.activo.is_(True)).order_by(Mision.created_at)).all()
    resultado: list[MisionDisponibleResponse] = []
    for mision in misiones:
        completadas_cliente = db.scalars(
            select(MisionCompletada)
            .options(joinedload(MisionCompletada.mision), joinedload(MisionCompletada.cliente))
            .where(MisionCompletada.cliente_id == cliente.id, MisionCompletada.mision_id == mision.id)
        ).all()
        aprobadas = [c for c in completadas_cliente if c.estado == EstadoMisionCompletada.APROBADA]
        tiene_pendiente = any(c.estado == EstadoMisionCompletada.PENDIENTE for c in completadas_cliente)
        sin_canjear = [c for c in aprobadas if not c.recompensa_aplicada]

        progreso = None
        if mision.tipo == TipoMision.ACTIVIDAD and mision.condicion_valor is not None:
            desde = (
                datetime.now(timezone.utc) - timedelta(days=mision.periodo_dias)
                if mision.periodo_dias
                else None
            )
            pedidos = _pedidos_pagados_cliente(db, cliente.id, desde)
            if mision.condicion_tipo and mision.condicion_tipo.value == "PEDIDOS_EN_MES":
                progreso = float(len(pedidos))
            elif mision.condicion_tipo and mision.condicion_tipo.value == "TOTAL_GASTADO_MES":
                progreso = sum(float(p.total or 0) for p in pedidos)

        resultado.append(
            MisionDisponibleResponse(
                mision=MisionResponse.from_model(mision),
                vecesCompletadas=len(aprobadas),
                puedeCompletarDeNuevo=len(aprobadas) < mision.usos_por_cliente,
                progresoActual=progreso,
                tienePendiente=tiene_pendiente,
                completadasSinCanjear=[MisionCompletadaResponse.from_model(c) for c in sin_canjear],
            )
        )
    return resultado


@router.post(
    "/clientes/misiones/{mision_id}/reclamar",
    response_model=MisionCompletadaResponse,
    status_code=status.HTTP_201_CREATED,
)
def reclamar_mision(
    mision_id: str,
    payload: ReclamarMisionRequest,
    cliente: Cliente = Depends(get_current_cliente),
    db: Session = Depends(get_db),
) -> MisionCompletadaResponse:
    mision = _obtener_mision_o_404(db, mision_id)
    if not mision.activo or mision.tipo != TipoMision.RRSS:
        raise HTTPException(status.HTTP_409_CONFLICT, "Esta misión no se puede reclamar así.")
    if mision.requiere_url and not payload.urlEvidencia:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Debes adjuntar el link de tu publicación.")

    veces_completadas = len(
        db.scalars(
            select(MisionCompletada).where(
                MisionCompletada.cliente_id == cliente.id,
                MisionCompletada.mision_id == mision.id,
                MisionCompletada.estado != EstadoMisionCompletada.RECHAZADA,
            )
        ).all()
    )
    if veces_completadas >= mision.usos_por_cliente:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Ya completaste esta misión el máximo de veces permitido."
        )

    tiene_pendiente = db.scalar(
        select(MisionCompletada).where(
            MisionCompletada.cliente_id == cliente.id,
            MisionCompletada.mision_id == mision.id,
            MisionCompletada.estado == EstadoMisionCompletada.PENDIENTE,
        )
    )
    if tiene_pendiente is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "Ya tienes una reclamación de esta misión en revisión.")

    completada = MisionCompletada(
        cliente_id=cliente.id,
        mision_id=mision.id,
        estado=EstadoMisionCompletada.PENDIENTE,
        url_evidencia=payload.urlEvidencia,
        nota_cliente=payload.notaCliente,
    )
    db.add(completada)
    db.commit()
    db.refresh(completada)
    return MisionCompletadaResponse.from_model(completada)


def _generar_codigo_cupon() -> str:
    return f"MISION-{secrets.token_hex(3).upper()}"


@router.post(
    "/clientes/misiones/completadas/{completada_id}/canjear",
    response_model=CanjearRecompensaResponse,
)
def canjear_recompensa(
    completada_id: str,
    cliente: Cliente = Depends(get_current_cliente),
    db: Session = Depends(get_db),
) -> CanjearRecompensaResponse:
    completada = _obtener_completada_o_404(db, completada_id)
    if completada.cliente_id != cliente.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Misión completada no encontrada.")
    if completada.estado != EstadoMisionCompletada.APROBADA:
        raise HTTPException(status.HTTP_409_CONFLICT, "Esta misión todavía no está aprobada.")
    if completada.recompensa_aplicada:
        raise HTTPException(status.HTTP_409_CONFLICT, "Esta recompensa ya fue canjeada.")

    mision = completada.mision
    if mision.recompensa_tipo == RecompensaMisionTipo.DESCUENTO_PCT:
        completada.codigo_cupon = _generar_codigo_cupon()
        mensaje = (
            f"Cupón generado: {completada.codigo_cupon} ({mision.recompensa_valor}% de descuento). "
            "Muéstraselo a Jefa al hacer tu próximo pedido para que lo aplique."
        )
    elif mision.recompensa_tipo == RecompensaMisionTipo.PUNTOS:
        mensaje = (
            f"Recompensa de {mision.recompensa_valor} puntos registrada. "
            "Escríbele a Jefa por WhatsApp para que te los acredite."
        )
    else:
        mensaje = (
            f"Recompensa registrada: {mision.recompensa_texto}. "
            "Jefa se contactará contigo para coordinarla."
        )

    completada.recompensa_aplicada = True
    db.commit()
    db.refresh(completada)
    return CanjearRecompensaResponse(
        completada=MisionCompletadaResponse.from_model(completada), mensaje=mensaje
    )
