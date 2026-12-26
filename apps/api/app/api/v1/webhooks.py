from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.v1.pedidos import _recalcular_estado_pago
from app.api.v1.puntos import acreditar_puntos_pedido
from app.core.rate_limit import client_ip
from app.db.base import get_db
from app.models.audit import AuditLog
from app.models.comercial import EstadoPedido, EventoHistorialPedido, PagoPedido
from app.services.email import enviar_pago_confirmado, notificar_equipo_pago_confirmado
from app.services.mercadopago import MercadoPagoError, obtener_pago, verificar_firma_webhook
from app.services.misiones import verificar_misiones_actividad

router = APIRouter(prefix="/webhooks", tags=["webhooks"])


async def _tiene_body(request: Request) -> bool:
    body = await request.body()
    return bool(body)


@router.post("/mercadopago", status_code=status.HTTP_200_OK)
async def webhook_mercadopago(request: Request, db: Session = Depends(get_db)) -> dict:
    """Público, sin auth: Mercado Pago notifica aquí cuando cambia el estado
    de un pago. Siempre responde 200 salvo firma inválida, para que MP no
    reintente eventos que de todas formas vamos a ignorar."""
    body = await request.json() if await _tiene_body(request) else {}
    data_id = request.query_params.get("data.id") or (body.get("data") or {}).get("id")
    tipo = request.query_params.get("type") or body.get("type")

    if tipo != "payment" or not data_id:
        return {"recibido": True}

    x_signature = request.headers.get("x-signature")
    x_request_id = request.headers.get("x-request-id")
    if not verificar_firma_webhook(x_signature, x_request_id, str(data_id)):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Firma inválida.")

    try:
        pago_mp = obtener_pago(str(data_id))
    except MercadoPagoError:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, "No pudimos verificar el pago.")

    if pago_mp.get("status") != "approved":
        return {"recibido": True}

    referencia = pago_mp.get("external_reference")
    if not referencia:
        return {"recibido": True}

    pago = db.scalar(select(PagoPedido).where(PagoPedido.referencia == referencia))
    if pago is None or pago.pedido.estado != EstadoPedido.PENDIENTE_PAGO:
        return {"recibido": True}

    pago.confirmado_en = datetime.now(timezone.utc)
    pago.nota_confirmacion = "Confirmado automáticamente por Mercado Pago."
    pago.pedido.estado = _recalcular_estado_pago(pago.pedido)
    acreditar_puntos_pedido(db, pago.pedido)
    db.add(
        EventoHistorialPedido(
            pedido_id=pago.pedido_id,
            estado=pago.pedido.estado,
            nota="Pago confirmado por Mercado Pago (webhook).",
        )
    )
    db.add(
        AuditLog(
            actor_id=None,
            actor_email="webhook:mercadopago",
            accion="PEDIDO_PAGO_CONFIRMADO",
            entidad="Pedido",
            entidad_id=str(pago.pedido_id),
            detalle=f"{pago.pedido.referencia}: pago confirmado vía Mercado Pago.",
            ip=client_ip(request),
        )
    )
    if pago.pedido.estado in (EstadoPedido.PAGADO, EstadoPedido.PAGADO_COMPLETO):
        verificar_misiones_actividad(db, pago.pedido.cliente_id)
    db.commit()

    cliente = pago.pedido.cliente
    enviar_pago_confirmado(
        cliente.email, cliente.nombre, pago.pedido.referencia, str(pago.pedido.token_tracking)
    )
    notificar_equipo_pago_confirmado(pago.pedido.referencia, cliente.nombre, pago.pedido.total)

    return {"recibido": True}
