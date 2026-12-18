from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.db.base import get_db
from app.models.comercial import DESCUENTO_TRANSFERENCIA, ConfiguracionPagos
from app.models.rbac import RoleName
from app.schemas.configuracion import ActualizarConfiguracionPagosRequest, ConfiguracionPagosResponse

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
    db.commit()
    db.refresh(config)
    return ConfiguracionPagosResponse.from_model(config)
