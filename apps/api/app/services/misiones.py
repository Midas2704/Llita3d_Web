import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.comercial import EstadoPedido, Pedido
from app.models.misiones import (
    CondicionMisionTipo,
    EstadoMisionCompletada,
    Mision,
    MisionCompletada,
    TipoMision,
)

ESTADOS_PEDIDO_PAGADO = (EstadoPedido.PAGADO, EstadoPedido.PAGADO_COMPLETO)


def _pedidos_pagados_cliente(db: Session, cliente_id: uuid.UUID, desde: datetime | None = None):
    stmt = select(Pedido).where(Pedido.cliente_id == cliente_id, Pedido.estado.in_(ESTADOS_PEDIDO_PAGADO))
    if desde is not None:
        stmt = stmt.where(Pedido.created_at >= desde)
    return db.scalars(stmt).all()


def _condicion_cumplida(db: Session, cliente_id: uuid.UUID, mision: Mision) -> bool:
    if mision.condicion_tipo == CondicionMisionTipo.PRIMER_PEDIDO:
        total_pagados = db.scalar(
            select(func.count(Pedido.id)).where(
                Pedido.cliente_id == cliente_id, Pedido.estado.in_(ESTADOS_PEDIDO_PAGADO)
            )
        )
        return (total_pagados or 0) == 1

    if mision.condicion_tipo == CondicionMisionTipo.NTH_PEDIDO:
        total_pagados = db.scalar(
            select(func.count(Pedido.id)).where(
                Pedido.cliente_id == cliente_id, Pedido.estado.in_(ESTADOS_PEDIDO_PAGADO)
            )
        )
        return mision.condicion_valor is not None and (total_pagados or 0) == int(mision.condicion_valor)

    desde = (
        datetime.now(timezone.utc) - timedelta(days=mision.periodo_dias) if mision.periodo_dias else None
    )
    pedidos = _pedidos_pagados_cliente(db, cliente_id, desde)

    if mision.condicion_tipo == CondicionMisionTipo.PEDIDOS_EN_MES:
        return mision.condicion_valor is not None and len(pedidos) >= mision.condicion_valor

    if mision.condicion_tipo == CondicionMisionTipo.TOTAL_GASTADO_MES:
        total_gastado = sum(float(p.total or 0) for p in pedidos)
        return mision.condicion_valor is not None and total_gastado >= float(mision.condicion_valor)

    return False


def verificar_misiones_actividad(db: Session, cliente_id: uuid.UUID) -> list[MisionCompletada]:
    """Llamado justo después de que un pedido queda 100% pagado (ver
    POST .../confirmar-pago, POST .../pagos/manual y el webhook de Mercado
    Pago en apps/api/app/api/v1/pedidos.py y webhooks.py). Evalúa las
    misiones ACTIVIDAD activas que el cliente aún puede completar y crea un
    MisionCompletada(estado=APROBADA) por cada una que se cumple. No hace
    commit: el llamador decide cuándo."""
    # La sesión usa autoflush=False (app/db/base.py): hay que forzar el
    # flush para que el cambio de estado del pedido (recién hecho por el
    # llamador, sin commit todavía) sea visible en las consultas de abajo.
    db.flush()
    misiones = db.scalars(
        select(Mision).where(Mision.tipo == TipoMision.ACTIVIDAD, Mision.activo.is_(True))
    ).all()

    nuevas: list[MisionCompletada] = []
    for mision in misiones:
        veces_completadas = db.scalar(
            select(func.count(MisionCompletada.id)).where(
                MisionCompletada.cliente_id == cliente_id, MisionCompletada.mision_id == mision.id
            )
        )
        if (veces_completadas or 0) >= mision.usos_por_cliente:
            continue
        if not _condicion_cumplida(db, cliente_id, mision):
            continue
        completada = MisionCompletada(
            cliente_id=cliente_id,
            mision_id=mision.id,
            estado=EstadoMisionCompletada.APROBADA,
            revisado_en=datetime.now(timezone.utc),
        )
        db.add(completada)
        nuevas.append(completada)

    if nuevas:
        db.flush()
    return nuevas
