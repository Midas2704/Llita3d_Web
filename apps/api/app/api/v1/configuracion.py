from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.db.base import get_db
from app.models.comercial import DESCUENTO_TRANSFERENCIA, ConfiguracionPagos
from app.models.rbac import RoleName
from app.models.terminos import TerminosCondiciones
from app.schemas.configuracion import (
    ActualizarConfiguracionPagosRequest,
    ActualizarTerminosCondicionesRequest,
    CondicionesPagoPublicasResponse,
    ConfiguracionPagosResponse,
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
        cuotasHabilitado=config.cuotas_habilitado,
        cuotasMontoMinimo=float(config.cuotas_monto_minimo),
        cuotasMaximas=config.cuotas_maximas,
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
    config.cuotas_habilitado = payload.cuotasHabilitado
    config.cuotas_monto_minimo = payload.cuotasMontoMinimo
    config.cuotas_maximas = payload.cuotasMaximas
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
