import uuid
from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.db.base import get_db
from app.models.produccion import OrdenTaller
from app.models.rbac import RoleName
from app.models.tarifas import TarifaDinamica, TipoTarifaDinamica
from app.schemas.tarifas import (
    ActualizarTarifaDinamicaRequest,
    CalcularRecargoRequest,
    CalcularRecargoResponse,
    CrearTarifaDinamicaRequest,
    RazonRecargoResponse,
    TarifaDinamicaResponse,
)

router = APIRouter(prefix="/tarifas-dinamicas", tags=["tarifas-dinamicas"])

ROLES_ESCRITURA = (RoleName.SUPERADMIN, RoleName.COMERCIAL)

# Órdenes de taller que siguen ocupando un cupo de producción esa semana.
# TERMINADO/FALLIDO ya liberaron o nunca ocuparon el cupo.
ESTADOS_ORDEN_ACTIVA = ("EN_COLA", "IMPRIMIENDO")

# Peso por defecto de cada pieza al calcular la carga de la semana: los
# trofeos (piezas más grandes) pesan más que una medalla. Heurística simple
# basada en el nombre/categoría del producto; se puede refinar más adelante
# si hace falta más precisión por tipo de producto.
PESO_TROFEO = 1.5
PESO_DEFAULT = 1.0


def _peso_pieza(tipo_producto: str | None) -> float:
    if tipo_producto and "trofeo" in tipo_producto.lower():
        return PESO_TROFEO
    return PESO_DEFAULT


def _obtener_o_404(db: Session, tarifa_id: str) -> TarifaDinamica:
    try:
        id_valido = uuid.UUID(tarifa_id)
    except ValueError as exc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Tarifa dinámica no encontrada") from exc
    tarifa = db.get(TarifaDinamica, id_valido)
    if tarifa is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Tarifa dinámica no encontrada")
    return tarifa


def _carga_semana(db: Session, fecha_entrega: date) -> float:
    """Suma de piezas de OrdenTaller activas cuya entrega cae en la misma
    semana (lunes a domingo) que `fecha_entrega`."""
    inicio_semana = fecha_entrega - timedelta(days=fecha_entrega.weekday())
    fin_semana = inicio_semana + timedelta(days=6)
    stmt = select(func.coalesce(func.sum(OrdenTaller.cantidad), 0)).where(
        OrdenTaller.estado.in_(ESTADOS_ORDEN_ACTIVA),
        OrdenTaller.fecha_entrega_estimada.is_not(None),
        OrdenTaller.fecha_entrega_estimada >= inicio_semana,
        OrdenTaller.fecha_entrega_estimada <= fin_semana,
    )
    return float(db.scalar(stmt) or 0)


def calcular_recargo(
    db: Session,
    *,
    tipo_pedido: str,
    fecha_entrega_deseada: date | None,
    cantidad_piezas: int = 1,
    tipo_producto: str | None = None,
) -> tuple[float, str | None, list[dict]]:
    """Calcula el recargo dinámico total (%) combinando las tarifas activas
    que apliquen. Dentro de un mismo `tipo` de tarifa se toma la de mayor
    recargo (para no acumular, p. ej., dos umbrales de plazo a la vez); entre
    tipos distintos (plazo + carga + festivo) los recargos se suman, porque
    son factores independientes. Devuelve (recargoPct, razon_texto, razones)."""
    hoy = date.today()
    fecha_festivo = fecha_entrega_deseada or hoy
    dias_restantes = (fecha_entrega_deseada - hoy).days if fecha_entrega_deseada else None

    campo_aplica = (
        TarifaDinamica.aplica_a_tienda if tipo_pedido == "tienda" else TarifaDinamica.aplica_a_cotizador
    )
    tarifas = db.scalars(
        select(TarifaDinamica).where(TarifaDinamica.activo.is_(True), campo_aplica.is_(True))
    ).all()

    carga_semana_existente: float | None = None
    mejor_por_tipo: dict[TipoTarifaDinamica, tuple[float, str]] = {}

    for tarifa in tarifas:
        if tarifa.tipo == TipoTarifaDinamica.PLAZO_ENTREGA:
            if dias_restantes is None or dias_restantes < 0 or tarifa.dias_maximo is None:
                continue
            if dias_restantes > tarifa.dias_maximo:
                continue
        elif tarifa.tipo == TipoTarifaDinamica.CAPACIDAD_SEMANA:
            if fecha_entrega_deseada is None or tarifa.piezas_minimo is None:
                continue
            if carga_semana_existente is None:
                carga_semana_existente = _carga_semana(db, fecha_entrega_deseada)
            carga_total = carga_semana_existente + cantidad_piezas * _peso_pieza(tipo_producto)
            if carga_total < tarifa.piezas_minimo:
                continue
        elif tarifa.tipo == TipoTarifaDinamica.FECHA_FESTIVA:
            if tarifa.fecha_inicio is None or tarifa.fecha_fin is None:
                continue
            if not (tarifa.fecha_inicio <= fecha_festivo <= tarifa.fecha_fin):
                continue
        else:
            continue

        recargo_actual = float(tarifa.recargo_pct)
        mejor_previo = mejor_por_tipo.get(tarifa.tipo)
        if mejor_previo is None or recargo_actual > mejor_previo[0]:
            mejor_por_tipo[tarifa.tipo] = (recargo_actual, tarifa.nombre)

    if not mejor_por_tipo:
        return 0.0, None, []

    razones = [{"nombre": nombre, "recargoPct": pct} for pct, nombre in mejor_por_tipo.values()]
    recargo_total = round(sum(pct for pct, _ in mejor_por_tipo.values()), 2)
    razon_texto = "; ".join(f"{r['nombre']} (+{r['recargoPct']:g}%)" for r in razones)
    return recargo_total, razon_texto, razones


@router.get("/vigentes", response_model=list[TarifaDinamicaResponse])
def listar_vigentes(db: Session = Depends(get_db)) -> list[TarifaDinamicaResponse]:
    """Tarifas dinámicas activas útiles para mostrar un aviso informativo
    (banner) sin necesitar los datos de un pedido concreto: plazo corto
    (siempre vigente mientras esté activa) y fechas festivas que incluyen
    hoy. CAPACIDAD_SEMANA no se expone acá porque depende de la fecha de
    entrega y cantidad que pida el cliente (ver POST /calcular)."""
    hoy = date.today()
    tarifas = db.scalars(select(TarifaDinamica).where(TarifaDinamica.activo.is_(True))).all()
    def _es_vigente(t: TarifaDinamica) -> bool:
        if t.tipo == TipoTarifaDinamica.PLAZO_ENTREGA:
            return True
        if t.tipo == TipoTarifaDinamica.FECHA_FESTIVA:
            return bool(t.fecha_inicio and t.fecha_fin and t.fecha_inicio <= hoy <= t.fecha_fin)
        return False

    vigentes = [t for t in tarifas if _es_vigente(t)]
    return [TarifaDinamicaResponse.from_model(t) for t in vigentes]


@router.post("/calcular", response_model=CalcularRecargoResponse)
def calcular(payload: CalcularRecargoRequest, db: Session = Depends(get_db)) -> CalcularRecargoResponse:
    recargo_pct, razon, razones = calcular_recargo(
        db,
        tipo_pedido=payload.tipoPedido,
        fecha_entrega_deseada=payload.fechaEntregaDeseada,
        cantidad_piezas=payload.cantidadPiezas,
        tipo_producto=payload.tipoProducto,
    )
    return CalcularRecargoResponse(
        recargoPct=recargo_pct,
        razon=razon,
        razones=[RazonRecargoResponse(**r) for r in razones],
    )


@router.get(
    "",
    response_model=list[TarifaDinamicaResponse],
    dependencies=[Depends(require_roles(*ROLES_ESCRITURA))],
)
def listar(db: Session = Depends(get_db)) -> list[TarifaDinamicaResponse]:
    tarifas = db.scalars(select(TarifaDinamica).order_by(TarifaDinamica.tipo, TarifaDinamica.nombre)).all()
    return [TarifaDinamicaResponse.from_model(t) for t in tarifas]


@router.post(
    "",
    response_model=TarifaDinamicaResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(*ROLES_ESCRITURA))],
)
def crear(payload: CrearTarifaDinamicaRequest, db: Session = Depends(get_db)) -> TarifaDinamicaResponse:
    tarifa = TarifaDinamica(
        nombre=payload.nombre,
        tipo=TipoTarifaDinamica(payload.tipo),
        activo=payload.activo,
        recargo_pct=payload.recargoPct,
        dias_maximo=payload.diasMaximo,
        piezas_minimo=payload.piezasMinimo,
        fecha_inicio=payload.fechaInicio,
        fecha_fin=payload.fechaFin,
        aplica_a_tienda=payload.aplicaATienda,
        aplica_a_cotizador=payload.aplicaACotizador,
    )
    db.add(tarifa)
    db.commit()
    db.refresh(tarifa)
    return TarifaDinamicaResponse.from_model(tarifa)


@router.put(
    "/{tarifa_id}",
    response_model=TarifaDinamicaResponse,
    dependencies=[Depends(require_roles(*ROLES_ESCRITURA))],
)
def actualizar(
    tarifa_id: str, payload: ActualizarTarifaDinamicaRequest, db: Session = Depends(get_db)
) -> TarifaDinamicaResponse:
    tarifa = _obtener_o_404(db, tarifa_id)
    datos = payload.model_dump(exclude_unset=True)

    dias_maximo = datos.get("diasMaximo", tarifa.dias_maximo)
    piezas_minimo = datos.get("piezasMinimo", tarifa.piezas_minimo)
    fecha_inicio = datos.get("fechaInicio", tarifa.fecha_inicio)
    fecha_fin = datos.get("fechaFin", tarifa.fecha_fin)
    error_422 = status.HTTP_422_UNPROCESSABLE_ENTITY
    if tarifa.tipo == TipoTarifaDinamica.PLAZO_ENTREGA and dias_maximo is None:
        raise HTTPException(error_422, "diasMaximo es obligatorio para este tipo")
    if tarifa.tipo == TipoTarifaDinamica.CAPACIDAD_SEMANA and piezas_minimo is None:
        raise HTTPException(error_422, "piezasMinimo es obligatorio para este tipo")
    if tarifa.tipo == TipoTarifaDinamica.FECHA_FESTIVA:
        if fecha_inicio is None or fecha_fin is None:
            raise HTTPException(error_422, "fechaInicio y fechaFin son obligatorios para este tipo")
        if fecha_fin < fecha_inicio:
            raise HTTPException(error_422, "fechaFin no puede ser anterior a fechaInicio")

    campo_a_atributo = {
        "nombre": "nombre",
        "activo": "activo",
        "recargoPct": "recargo_pct",
        "diasMaximo": "dias_maximo",
        "piezasMinimo": "piezas_minimo",
        "fechaInicio": "fecha_inicio",
        "fechaFin": "fecha_fin",
        "aplicaATienda": "aplica_a_tienda",
        "aplicaACotizador": "aplica_a_cotizador",
    }
    for campo, valor in datos.items():
        setattr(tarifa, campo_a_atributo[campo], valor)

    db.commit()
    db.refresh(tarifa)
    return TarifaDinamicaResponse.from_model(tarifa)


@router.delete(
    "/{tarifa_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_roles(*ROLES_ESCRITURA))],
)
def eliminar(tarifa_id: str, db: Session = Depends(get_db)) -> None:
    tarifa = _obtener_o_404(db, tarifa_id)
    db.delete(tarifa)
    db.commit()
