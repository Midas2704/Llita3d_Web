from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.db.base import get_db
from app.models.comercial import DESCUENTO_TRANSFERENCIA, ConfiguracionPagos
from app.models.rbac import RoleName
from app.schemas.configuracion import (
    ActualizarConfiguracionPagosRequest,
    CondicionesPagoPublicasResponse,
    ConfiguracionPagosResponse,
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
