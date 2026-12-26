import csv
import io
from datetime import date

from fastapi import APIRouter, Depends, status
from fastapi.responses import PlainTextResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.db.base import get_db
from app.models.comercial import Pedido
from app.models.finanzas import Gasto
from app.models.rbac import RoleName
from app.schemas.finanzas import CrearGastoRequest, GastoResponse

router = APIRouter(prefix="/finanzas", tags=["finanzas"])

ROLES_FINANZAS = (RoleName.SUPERADMIN, RoleName.COMERCIAL, RoleName.FINANZAS)

ETIQUETAS_CATEGORIA_GASTO = {
    "FILAMENTO": "Filamento",
    "INSUMO": "Insumo",
    "SERVICIO": "Servicio",
    "OTRO": "Otro",
}


@router.get(
    "/gastos", response_model=list[GastoResponse], dependencies=[Depends(require_roles(*ROLES_FINANZAS))]
)
def listar_gastos(db: Session = Depends(get_db)) -> list[GastoResponse]:
    gastos = db.scalars(select(Gasto).order_by(Gasto.fecha.desc())).all()
    return [GastoResponse.from_model(g) for g in gastos]


@router.post(
    "/gastos",
    response_model=GastoResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(*ROLES_FINANZAS))],
)
def crear_gasto(payload: CrearGastoRequest, db: Session = Depends(get_db)) -> GastoResponse:
    gasto = Gasto(
        categoria=payload.categoria,
        descripcion=payload.descripcion,
        monto=payload.monto,
        fecha=date.fromisoformat(payload.fecha[:10]),
    )
    db.add(gasto)
    db.commit()
    db.refresh(gasto)
    return GastoResponse.from_model(gasto)


def _movimientos_caja(db: Session) -> list[dict]:
    # Ingresos (E07): se derivan de los pagos ya confirmados en Pedidos (E05),
    # no de una contabilidad real. Cada pago confirmado aporta un ingreso
    # propio (en pedidos personalizados eso es el adelanto y, más tarde, el
    # saldo por separado), sin importar el estado actual del pedido.
    pedidos = db.scalars(select(Pedido)).unique().all()
    movimientos = []
    for pedido in pedidos:
        for pago in pedido.pagos:
            if not pago.confirmado_en:
                continue
            etiqueta_etapa = {"ADELANTO": " (adelanto)", "SALDO": " (saldo)", "CUOTA": " (cuota)"}.get(
                pago.tipo.value, ""
            )
            movimientos.append(
                {
                    "fecha": pago.confirmado_en.isoformat(),
                    "tipo": "INGRESO",
                    "descripcion": f"{pedido.referencia} · {pedido.producto_nombre}{etiqueta_etapa}",
                    "monto": float(pago.monto),
                }
            )
    for gasto in db.scalars(select(Gasto)).all():
        etiqueta = ETIQUETAS_CATEGORIA_GASTO.get(gasto.categoria, gasto.categoria)
        movimientos.append(
            {
                "fecha": gasto.fecha.isoformat(),
                "tipo": "GASTO",
                "descripcion": f"{etiqueta} · {gasto.descripcion}",
                "monto": float(gasto.monto),
            }
        )
    movimientos.sort(key=lambda m: m["fecha"])
    return movimientos


@router.get(
    "/movimientos",
    dependencies=[Depends(require_roles(*ROLES_FINANZAS))],
)
def listar_movimientos(db: Session = Depends(get_db)) -> list[dict]:
    return _movimientos_caja(db)


@router.get(
    "/flujo-caja",
    dependencies=[Depends(require_roles(*ROLES_FINANZAS))],
)
def flujo_caja(db: Session = Depends(get_db)) -> list[dict]:
    movimientos = _movimientos_caja(db)
    por_mes: dict[str, dict] = {}
    for mov in movimientos:
        mes = mov["fecha"][:7]
        actual = por_mes.setdefault(mes, {"mes": mes, "ingresos": 0.0, "gastos": 0.0, "neto": 0.0})
        if mov["tipo"] == "INGRESO":
            actual["ingresos"] += mov["monto"]
        else:
            actual["gastos"] += mov["monto"]
        actual["neto"] = actual["ingresos"] - actual["gastos"]
    return sorted(por_mes.values(), key=lambda f: f["mes"])


@router.get(
    "/export.csv",
    dependencies=[Depends(require_roles(*ROLES_FINANZAS))],
)
def exportar_csv(db: Session = Depends(get_db)) -> PlainTextResponse:
    movimientos = _movimientos_caja(db)
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(["Fecha", "Tipo", "Descripción", "Monto"])
    for mov in movimientos:
        writer.writerow(
            [
                mov["fecha"][:10],
                "Ingreso" if mov["tipo"] == "INGRESO" else "Gasto",
                mov["descripcion"],
                str(mov["monto"]),
            ]
        )
    return PlainTextResponse(buffer.getvalue(), media_type="text/csv")
