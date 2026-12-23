"""Lógica de la tarjeta de fidelización (sellos por compra). Ver
app.models.fidelizacion y el router app.api.v1.fidelizacion.
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.comercial import Cliente, Pedido
from app.models.fidelizacion import (
    SELLOS_PARA_RECOMPENSA_DEFAULT,
    ConfigFidelizacion,
    RecompensaTarjeta,
    SelloTarjeta,
    TarjetaFidelizacion,
    TipoRecompensaFidelizacion,
)
from app.services.email import enviar_recompensa_ganada

DESCRIPCION_RECOMPENSA_DEFAULT = "10% de descuento en tu próximo pedido"


def obtener_config_fidelizacion(db: Session) -> ConfigFidelizacion:
    config = db.get(ConfigFidelizacion, "global")
    if config is None:
        config = ConfigFidelizacion(
            id="global",
            activa=False,
            sellos_para_recompensa=SELLOS_PARA_RECOMPENSA_DEFAULT,
            tipo_recompensa=TipoRecompensaFidelizacion.DESCUENTO_10PCT,
            descripcion_recompensa=DESCRIPCION_RECOMPENSA_DEFAULT,
            mostrar_progreso_publico=True,
        )
        db.add(config)
        db.commit()
        db.refresh(config)
    return config


def obtener_o_crear_tarjeta(db: Session, cliente: Cliente, config: ConfigFidelizacion) -> TarjetaFidelizacion:
    tarjeta = db.scalar(select(TarjetaFidelizacion).where(TarjetaFidelizacion.cliente_id == cliente.id))
    if tarjeta is None:
        tarjeta = TarjetaFidelizacion(
            cliente_id=cliente.id,
            sellos_actuales=0,
            sellos_para_recompensa=config.sellos_para_recompensa,
            recompensas_ganadas=0,
            recompensas_canjeadas=0,
            activa=True,
        )
        db.add(tarjeta)
        db.commit()
        db.refresh(tarjeta)
    return tarjeta


def acreditar_sello_pedido(db: Session, pedido: Pedido) -> None:
    """Acredita un sello en la tarjeta del cliente dueño de `pedido`, llamado
    cuando el pedido pasa a ENTREGADO (ver POST /pedidos/{id}/recibir).
    Idempotente: si ya existe un sello para este pedido, no hace nada. Si el
    programa está desactivado, tampoco acredita."""
    config = obtener_config_fidelizacion(db)
    if not config.activa:
        return

    ya_existe = db.scalar(select(SelloTarjeta).where(SelloTarjeta.pedido_id == pedido.id))
    if ya_existe is not None:
        return

    cliente = db.get(Cliente, pedido.cliente_id)
    if cliente is None:
        return

    tarjeta = obtener_o_crear_tarjeta(db, cliente, config)
    tarjeta.sellos_actuales += 1
    sello_numero = tarjeta.sellos_actuales
    db.add(SelloTarjeta(tarjeta_id=tarjeta.id, pedido_id=pedido.id, sello_numero=sello_numero))

    if tarjeta.sellos_actuales >= tarjeta.sellos_para_recompensa:
        tarjeta.sellos_actuales = 0
        tarjeta.recompensas_ganadas += 1
        recompensa = RecompensaTarjeta(
            tarjeta_id=tarjeta.id,
            numero_recompensa=tarjeta.recompensas_ganadas,
            tipo=config.tipo_recompensa,
            descripcion=config.descripcion_recompensa,
            canjeada=False,
        )
        db.add(recompensa)
        db.add(tarjeta)
        db.commit()
        enviar_recompensa_ganada(cliente.email, cliente.nombre, config.descripcion_recompensa)
        return

    db.add(tarjeta)
    db.commit()
