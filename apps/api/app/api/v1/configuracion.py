import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.db.base import get_db
from app.models.comercial import DESCUENTO_TRANSFERENCIA, ConfiguracionPagos, DescuentoVolumen
from app.models.rbac import RoleName
from app.models.terminos import TerminosCondiciones
from app.schemas.configuracion import (
    ActualizarConfiguracionPagosRequest,
    ActualizarDescuentoVolumenRequest,
    ActualizarTerminosCondicionesRequest,
    CondicionesPagoPublicasResponse,
    ConfiguracionPagosResponse,
    CrearDescuentoVolumenRequest,
    DescuentoVolumenResponse,
    TerminosCondicionesResponse,
)

router = APIRouter(prefix="/configuracion", tags=["configuracion"])


def obtener_configuracion_pagos(db: Session) -> ConfiguracionPagos:
    config = db.get(ConfiguracionPagos, "global")
    if config is None:
        config = ConfiguracionPagos(id="global", descuento_transferencia_pct=DESCUENTO_TRANSFERENCIA)
        db.add(config)
        db.commit()
        db.refresh(config)
    return config


@router.get(
    "/pagos",
    response_model=ConfiguracionPagosResponse,
    dependencies=[Depends(require_roles(RoleName.SUPERADMIN))],
)
def obtener(db: Session = Depends(get_db)) -> ConfiguracionPagosResponse:
    return ConfiguracionPagosResponse.from_model(obtener_configuracion_pagos(db))


@router.get("/pagos/publico", response_model=CondicionesPagoPublicasResponse)
def obtener_publico(db: Session = Depends(get_db)) -> CondicionesPagoPublicasResponse:
    """Sin auth: lo que necesita mostrar la web pública (cotizador, checkout)
    de las condiciones de pago. No expone el % de descuento por
    transferencia (ese es un detalle interno de pricing)."""
    config = obtener_configuracion_pagos(db)
    return CondicionesPagoPublicasResponse(
        adelantoPedidoPersonalizadoPct=float(config.adelanto_pedido_personalizado_pct),
        textoCondicionesPago=config.texto_condiciones_pago,
        pagoAlRecibirHabilitado=config.pago_al_recibir_habilitado,
    )


@router.put(
    "/pagos",
    response_model=ConfiguracionPagosResponse,
    dependencies=[Depends(require_roles(RoleName.SUPERADMIN))],
)
def actualizar(
    payload: ActualizarConfiguracionPagosRequest, db: Session = Depends(get_db)
) -> ConfiguracionPagosResponse:
    config = obtener_configuracion_pagos(db)
    config.descuento_transferencia_pct = payload.descuentoTransferenciaPct
    config.adelanto_pedido_personalizado_pct = payload.adelantoPedidoPersonalizadoPct
    config.texto_condiciones_pago = payload.textoCondicionesPago
    config.pago_al_recibir_habilitado = payload.pagoAlRecibirHabilitado
    db.commit()
    db.refresh(config)
    return ConfiguracionPagosResponse.from_model(config)


def obtener_terminos_condiciones(db: Session) -> TerminosCondiciones:
    config = db.get(TerminosCondiciones, "global")
    if config is None:
        # La migración 0026 siembra la fila; esto solo cubre el caso de una
        # base de datos sin esa migración aplicada todavía.
        config = TerminosCondiciones(
            id="global",
            condiciones_generales="Pendiente de redactar.",
            plazos_entrega="Pendiente de redactar.",
            condiciones_pago="Pendiente de redactar.",
            cancelaciones="Pendiente de redactar.",
            politica_devoluciones="Pendiente de redactar.",
        )
        db.add(config)
        db.commit()
        db.refresh(config)
    return config


@router.get("/terminos", response_model=TerminosCondicionesResponse)
def obtener_terminos(db: Session = Depends(get_db)) -> TerminosCondicionesResponse:
    """Pública: la consume la página /terminos y el panel admin para precargar el formulario."""
    return TerminosCondicionesResponse.from_model(obtener_terminos_condiciones(db))


@router.put(
    "/terminos",
    response_model=TerminosCondicionesResponse,
    dependencies=[Depends(require_roles(RoleName.SUPERADMIN))],
)
def actualizar_terminos(
    payload: ActualizarTerminosCondicionesRequest, db: Session = Depends(get_db)
) -> TerminosCondicionesResponse:
    config = obtener_terminos_condiciones(db)
    campo_por_clave = {
        "condicionesGenerales": "condiciones_generales",
        "plazosEntrega": "plazos_entrega",
        "condicionesPago": "condiciones_pago",
        "cancelaciones": "cancelaciones",
        "politicaDevoluciones": "politica_devoluciones",
    }
    datos = payload.model_dump(exclude_unset=True)
    for clave, valor in datos.items():
        setattr(config, campo_por_clave[clave], valor)
    db.commit()
    db.refresh(config)
    return TerminosCondicionesResponse.from_model(config)


def calcular_descuento_volumen_pct(db: Session, cantidad_total: int) -> float:
    """% de descuento (0-100) que corresponde a una cantidad total de
    unidades, según el tramo activo más alto que la cantidad alcanza."""
    tramos = db.scalars(
        select(DescuentoVolumen)
        .where(DescuentoVolumen.activo.is_(True))
        .order_by(DescuentoVolumen.cantidad_minima.desc())
    ).all()
    for tramo in tramos:
        if cantidad_total >= tramo.cantidad_minima:
            return float(tramo.porcentaje)
    return 0.0


@router.get("/descuentos-volumen", response_model=list[DescuentoVolumenResponse])
def listar_descuentos_volumen(db: Session = Depends(get_db)) -> list[DescuentoVolumenResponse]:
    """Público: tramos activos, usados para mostrar el ahorro en /cotizar,
    /tienda y el carrito antes de comprar."""
    tramos = db.scalars(
        select(DescuentoVolumen).where(DescuentoVolumen.activo.is_(True)).order_by(DescuentoVolumen.orden)
    ).all()
    return [DescuentoVolumenResponse.from_model(t) for t in tramos]


@router.get(
    "/descuentos-volumen/admin",
    response_model=list[DescuentoVolumenResponse],
    dependencies=[Depends(require_roles(RoleName.SUPERADMIN, RoleName.COMERCIAL))],
)
def listar_descuentos_volumen_admin(db: Session = Depends(get_db)) -> list[DescuentoVolumenResponse]:
    tramos = db.scalars(select(DescuentoVolumen).order_by(DescuentoVolumen.orden)).all()
    return [DescuentoVolumenResponse.from_model(t) for t in tramos]


@router.post(
    "/descuentos-volumen",
    response_model=DescuentoVolumenResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(RoleName.SUPERADMIN, RoleName.COMERCIAL))],
)
def crear_descuento_volumen(
    payload: CrearDescuentoVolumenRequest, db: Session = Depends(get_db)
) -> DescuentoVolumenResponse:
    orden = db.scalar(select(DescuentoVolumen.orden).order_by(DescuentoVolumen.orden.desc())) or 0
    tramo = DescuentoVolumen(
        cantidad_minima=payload.cantidadMinima,
        porcentaje=payload.porcentaje,
        activo=payload.activo,
        orden=orden + 1,
    )
    db.add(tramo)
    db.commit()
    db.refresh(tramo)
    return DescuentoVolumenResponse.from_model(tramo)


def _obtener_descuento_volumen_o_404(db: Session, tramo_id: str) -> DescuentoVolumen:
    try:
        tramo_uuid = uuid.UUID(tramo_id)
    except ValueError:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Tramo no encontrado.")
    tramo = db.get(DescuentoVolumen, tramo_uuid)
    if tramo is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Tramo no encontrado.")
    return tramo


@router.put(
    "/descuentos-volumen/{tramo_id}",
    response_model=DescuentoVolumenResponse,
    dependencies=[Depends(require_roles(RoleName.SUPERADMIN, RoleName.COMERCIAL))],
)
def actualizar_descuento_volumen(
    tramo_id: str, payload: ActualizarDescuentoVolumenRequest, db: Session = Depends(get_db)
) -> DescuentoVolumenResponse:
    tramo = _obtener_descuento_volumen_o_404(db, tramo_id)
    tramo.cantidad_minima = payload.cantidadMinima
    tramo.porcentaje = payload.porcentaje
    tramo.activo = payload.activo
    db.commit()
    db.refresh(tramo)
    return DescuentoVolumenResponse.from_model(tramo)


@router.delete(
    "/descuentos-volumen/{tramo_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_roles(RoleName.SUPERADMIN, RoleName.COMERCIAL))],
)
def eliminar_descuento_volumen(tramo_id: str, db: Session = Depends(get_db)) -> None:
    tramo = _obtener_descuento_volumen_o_404(db, tramo_id)
    db.delete(tramo)
    db.commit()
