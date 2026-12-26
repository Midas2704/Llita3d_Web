from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.db.base import get_db
from app.models.comercial import DESCUENTO_TRANSFERENCIA, ConfiguracionPagos
from app.models.configuracion_global import ConfiguracionGlobal, PreguntaFrecuente
from app.models.rbac import RoleName
from app.models.terminos import TerminosCondiciones
from app.schemas.configuracion import (
    ActualizarConfiguracionGlobalRequest,
    ActualizarConfiguracionPagosRequest,
    ActualizarPreguntaFrecuenteRequest,
    ActualizarTerminosCondicionesRequest,
    CondicionesPagoPublicasResponse,
    ConfiguracionGlobalResponse,
    ConfiguracionPagosResponse,
    CrearPreguntaFrecuenteRequest,
    PreguntaFrecuenteResponse,
    ReordenarPreguntasFrecuentesRequest,
    TerminosCondicionesResponse,
)

router = APIRouter(prefix="/configuracion", tags=["configuracion"])
ROLES_CONFIGURACION_GLOBAL = (RoleName.SUPERADMIN,)
ROLES_FAQ = (RoleName.SUPERADMIN, RoleName.MARKETING)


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


def obtener_configuracion_global(db: Session) -> ConfiguracionGlobal:
    config = db.get(ConfiguracionGlobal, "global")
    if config is None:
        # La migración 0035 siembra la fila; esto solo cubre el caso de una
        # base de datos sin esa migración aplicada todavía.
        config = ConfiguracionGlobal(id="global")
        db.add(config)
        db.commit()
        db.refresh(config)
    return config


@router.get("/global", response_model=ConfiguracionGlobalResponse)
def obtener_global(db: Session = Depends(get_db)) -> ConfiguracionGlobalResponse:
    """Pública: la consumen /contacto, /cotizar, /impresion-3d y el panel
    admin para precargar el formulario. No expone nada sensible."""
    return ConfiguracionGlobalResponse.from_model(obtener_configuracion_global(db))


@router.put(
    "/global",
    response_model=ConfiguracionGlobalResponse,
    dependencies=[Depends(require_roles(*ROLES_CONFIGURACION_GLOBAL))],
)
def actualizar_global(
    payload: ActualizarConfiguracionGlobalRequest, db: Session = Depends(get_db)
) -> ConfiguracionGlobalResponse:
    config = obtener_configuracion_global(db)
    campo_por_clave = {
        "emailContactoPublico": "email_contacto_publico",
        "horarioAtencion": "horario_atencion",
        "zonaCobertura": "zona_cobertura",
        "tiempoRespuestaCotizacion": "tiempo_respuesta_cotizacion",
        "limiteIntentosIaCotizador": "limite_intentos_ia_cotizador",
        "limiteIntentosIaDiseno": "limite_intentos_ia_diseno",
        "umbralStockBajoDefectoGramos": "umbral_stock_bajo_default_gramos",
        "impresion3dNotaAbsAsa": "impresion3d_nota_abs_asa",
    }
    campos_lista_por_clave = {
        "impresion3dMaquinas": "impresion3d_maquinas",
        "impresion3dCaracteristicas": "impresion3d_caracteristicas",
        "impresion3dMateriales": "impresion3d_materiales",
    }
    datos = payload.model_dump(exclude_unset=True)
    for clave, valor in datos.items():
        if clave in campo_por_clave:
            setattr(config, campo_por_clave[clave], valor)
        elif clave in campos_lista_por_clave:
            setattr(config, campos_lista_por_clave[clave], valor)
    db.commit()
    db.refresh(config)
    return ConfiguracionGlobalResponse.from_model(config)


def _obtener_pregunta_o_404(db: Session, pregunta_id: str) -> PreguntaFrecuente:
    try:
        pregunta_uuid = UUID(pregunta_id)
    except ValueError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pregunta no encontrada") from exc
    pregunta = db.get(PreguntaFrecuente, pregunta_uuid)
    if pregunta is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pregunta no encontrada")
    return pregunta


@router.get("/faq/publico", response_model=list[PreguntaFrecuenteResponse])
def listar_faq_publico(db: Session = Depends(get_db)) -> list[PreguntaFrecuenteResponse]:
    stmt = (
        select(PreguntaFrecuente)
        .where(PreguntaFrecuente.activa.is_(True))
        .order_by(PreguntaFrecuente.orden, PreguntaFrecuente.created_at)
    )
    preguntas = db.scalars(stmt).all()
    return [PreguntaFrecuenteResponse.from_model(p) for p in preguntas]


@router.get(
    "/faq",
    response_model=list[PreguntaFrecuenteResponse],
    dependencies=[Depends(require_roles(*ROLES_FAQ))],
)
def listar_faq(db: Session = Depends(get_db)) -> list[PreguntaFrecuenteResponse]:
    stmt = select(PreguntaFrecuente).order_by(PreguntaFrecuente.orden, PreguntaFrecuente.created_at)
    preguntas = db.scalars(stmt).all()
    return [PreguntaFrecuenteResponse.from_model(p) for p in preguntas]


@router.post(
    "/faq",
    response_model=PreguntaFrecuenteResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(*ROLES_FAQ))],
)
def crear_pregunta_faq(
    payload: CrearPreguntaFrecuenteRequest, db: Session = Depends(get_db)
) -> PreguntaFrecuenteResponse:
    stmt_max_orden = select(PreguntaFrecuente.orden).order_by(PreguntaFrecuente.orden.desc()).limit(1)
    maximo_orden = db.scalar(stmt_max_orden)
    pregunta = PreguntaFrecuente(
        pregunta=payload.pregunta,
        respuesta=payload.respuesta,
        activa=True,
        orden=(maximo_orden or 0) + 1,
    )
    db.add(pregunta)
    db.commit()
    db.refresh(pregunta)
    return PreguntaFrecuenteResponse.from_model(pregunta)


@router.patch(
    "/faq/orden",
    response_model=list[PreguntaFrecuenteResponse],
    dependencies=[Depends(require_roles(*ROLES_FAQ))],
)
def reordenar_faq(
    payload: ReordenarPreguntasFrecuentesRequest, db: Session = Depends(get_db)
) -> list[PreguntaFrecuenteResponse]:
    for item in payload.items:
        pregunta = _obtener_pregunta_o_404(db, item.id)
        pregunta.orden = item.orden
    db.commit()
    stmt = select(PreguntaFrecuente).order_by(PreguntaFrecuente.orden, PreguntaFrecuente.created_at)
    preguntas = db.scalars(stmt).all()
    return [PreguntaFrecuenteResponse.from_model(p) for p in preguntas]


@router.patch(
    "/faq/{pregunta_id}",
    response_model=PreguntaFrecuenteResponse,
    dependencies=[Depends(require_roles(*ROLES_FAQ))],
)
def actualizar_pregunta_faq(
    pregunta_id: str, payload: ActualizarPreguntaFrecuenteRequest, db: Session = Depends(get_db)
) -> PreguntaFrecuenteResponse:
    pregunta = _obtener_pregunta_o_404(db, pregunta_id)
    datos = payload.model_dump(exclude_unset=True)
    for campo, valor in datos.items():
        setattr(pregunta, campo, valor)
    db.commit()
    db.refresh(pregunta)
    return PreguntaFrecuenteResponse.from_model(pregunta)


@router.delete(
    "/faq/{pregunta_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_roles(*ROLES_FAQ))],
)
def eliminar_pregunta_faq(pregunta_id: str, db: Session = Depends(get_db)) -> None:
    pregunta = _obtener_pregunta_o_404(db, pregunta_id)
    db.delete(pregunta)
    db.commit()
