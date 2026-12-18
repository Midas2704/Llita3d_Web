from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.db.base import get_db
from app.models.produccion import ConfiguracionPrecioMaterial, MaterialImpresion, ParametrosCalculadora
from app.models.rbac import RoleName
from app.schemas.produccion import (
    ActualizarConfiguracionCalculadoraRequest,
    ConfiguracionCalculadoraResponse,
    MaterialPrecioItem,
    ParametrosCalculadoraOut,
)

router = APIRouter(prefix="/calculadora", tags=["calculadora"])

ROLES_CALCULADORA = (RoleName.SUPERADMIN, RoleName.COMERCIAL, RoleName.PRODUCCION)

# Valores iniciales de referencia (CLP, filamento genérico en Chile a dic. 2026)
# mientras el negocio no fija sus propios costos reales. A confirmar.
PRECIOS_GRAMO_POR_DEFECTO: dict[MaterialImpresion, float] = {
    MaterialImpresion.PLA: 9,
    MaterialImpresion.PETG: 11,
    MaterialImpresion.TPU: 14,
    MaterialImpresion.ABS: 10,
    MaterialImpresion.OTRO: 10,
}
PARAMETROS_POR_DEFECTO = {
    "costo_hora_maquina_clp": 300,
    "costo_kwh_clp": 150,
    "potencia_maquina_kw": 0.15,
    "overhead_pct": 40,
}


def _asegurar_configuracion(db: Session) -> tuple[list[ConfiguracionPrecioMaterial], ParametrosCalculadora]:
    existentes = {m.material: m for m in db.scalars(select(ConfiguracionPrecioMaterial)).all()}
    faltan_materiales = [m for m in PRECIOS_GRAMO_POR_DEFECTO if m not in existentes]
    falta_parametros = db.get(ParametrosCalculadora, "global") is None

    if faltan_materiales or falta_parametros:
        for material in faltan_materiales:
            precio = PRECIOS_GRAMO_POR_DEFECTO[material]
            db.add(ConfiguracionPrecioMaterial(material=material, precio_gramo_clp=precio))
        if falta_parametros:
            db.add(ParametrosCalculadora(id="global", **PARAMETROS_POR_DEFECTO))
        try:
            db.commit()
        except IntegrityError:
            # Otra solicitud concurrente sembró la misma fila primero (p. ej.
            # dos requests simultáneas contra una base recién creada): no es
            # un error real, solo se vuelve a leer lo que quedó guardado.
            db.rollback()

    materiales = list(db.scalars(select(ConfiguracionPrecioMaterial)).all())
    parametros = db.get(ParametrosCalculadora, "global")
    return materiales, parametros


def _response(
    materiales: list[ConfiguracionPrecioMaterial], parametros: ParametrosCalculadora
) -> ConfiguracionCalculadoraResponse:
    return ConfiguracionCalculadoraResponse(
        materiales=[
            MaterialPrecioItem(material=m.material, precioGramoClp=float(m.precio_gramo_clp))
            for m in materiales
        ],
        parametros=ParametrosCalculadoraOut(
            costoHoraMaquinaClp=float(parametros.costo_hora_maquina_clp),
            costoKwhClp=float(parametros.costo_kwh_clp),
            potenciaMaquinaKw=float(parametros.potencia_maquina_kw),
            overheadPct=float(parametros.overhead_pct),
        ),
    )


@router.get(
    "/config",
    response_model=ConfiguracionCalculadoraResponse,
    dependencies=[Depends(require_roles(*ROLES_CALCULADORA))],
)
def obtener_configuracion(db: Session = Depends(get_db)) -> ConfiguracionCalculadoraResponse:
    materiales, parametros = _asegurar_configuracion(db)
    return _response(materiales, parametros)


@router.put(
    "/config",
    response_model=ConfiguracionCalculadoraResponse,
    dependencies=[Depends(require_roles(*ROLES_CALCULADORA))],
)
def actualizar_configuracion(
    payload: ActualizarConfiguracionCalculadoraRequest, db: Session = Depends(get_db)
) -> ConfiguracionCalculadoraResponse:
    _asegurar_configuracion(db)

    for item in payload.materiales:
        fila = db.get(ConfiguracionPrecioMaterial, item.material)
        if fila is None:
            fila = ConfiguracionPrecioMaterial(material=item.material, precio_gramo_clp=item.precioGramoClp)
            db.add(fila)
        else:
            fila.precio_gramo_clp = item.precioGramoClp

    parametros = db.get(ParametrosCalculadora, "global")
    parametros.costo_hora_maquina_clp = payload.parametros.costoHoraMaquinaClp
    parametros.costo_kwh_clp = payload.parametros.costoKwhClp
    parametros.potencia_maquina_kw = payload.parametros.potenciaMaquinaKw
    parametros.overhead_pct = payload.parametros.overheadPct

    db.commit()
    materiales = list(db.scalars(select(ConfiguracionPrecioMaterial)).all())
    db.refresh(parametros)
    return _response(materiales, parametros)
