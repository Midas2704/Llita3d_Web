from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.models.comercial import CalificacionPedido
from app.schemas.comercial import ResumenCalificacionesResponse

router = APIRouter(prefix="/calificaciones", tags=["calificaciones"])


@router.get("/resumen", response_model=ResumenCalificacionesResponse)
def resumen(db: Session = Depends(get_db)) -> ResumenCalificacionesResponse:
    """Público: usado en la home para el contador real de clientes
    satisfechos (calificaciones de 4 o 5 estrellas)."""
    total = db.scalar(select(func.count()).select_from(CalificacionPedido)) or 0
    promedio = db.scalar(select(func.avg(CalificacionPedido.estrellas)))
    stmt_satisfechos = (
        select(func.count()).select_from(CalificacionPedido).where(CalificacionPedido.estrellas >= 4)
    )
    satisfechos = db.scalar(stmt_satisfechos) or 0
    promedio_redondeado = round(float(promedio), 1) if promedio is not None else 0.0
    return ResumenCalificacionesResponse(total=total, promedio=promedio_redondeado, satisfechos=satisfechos)
