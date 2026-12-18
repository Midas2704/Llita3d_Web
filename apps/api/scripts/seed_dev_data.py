"""Datos de ejemplo SOLO para desarrollo local: un cliente demo y un par de
pedidos en distintos estados, para poder probar el panel admin y el portal
cliente sin tener que crear todo a mano.

No se ejecuta automáticamente (no es parte de `alembic upgrade head`): hay
que correrlo a propósito, y nunca contra la base de datos de producción.

Uso (con el stack de docker-compose.yml arriba):
    docker compose exec api python -m scripts.seed_dev_data
"""
import sys
from datetime import datetime, timedelta, timezone

from sqlalchemy import select

from app.core.security import hash_password
from app.db.base import SessionLocal
from app.models.comercial import Cliente, EstadoPedido, EventoHistorialPedido, Pedido

DEMO_EMAIL = "camila.demo@example.com"
DEMO_PASSWORD = "CambiaEstaClave123"


def main() -> None:
    if "--si-es-produccion" not in sys.argv:
        confirmacion = input(
            "Esto crea datos de EJEMPLO (cliente + pedidos demo). "
            "No lo corras en producción. ¿Continuar? [s/N] "
        )
        if confirmacion.strip().lower() != "s":
            print("Cancelado.")
            return

    db = SessionLocal()
    try:
        cliente = db.scalar(select(Cliente).where(Cliente.email == DEMO_EMAIL))
        if cliente is None:
            cliente = Cliente(
                nombre="Camila Rojas (demo)",
                email=DEMO_EMAIL,
                hashed_password=hash_password(DEMO_PASSWORD),
                telefono="+56 9 1234 5678",
                direccion="Av. Siempre Viva 123, Santiago",
            )
            db.add(cliente)
            db.flush()
            print(f"Cliente demo creado: {DEMO_EMAIL} / {DEMO_PASSWORD}")
        else:
            print(f"Cliente demo ya existía: {DEMO_EMAIL}")

        if not db.scalar(select(Pedido).where(Pedido.cliente_id == cliente.id)):
            ahora = datetime.now(timezone.utc)
            pedido = Pedido(
                referencia="SOL-DEMO-0001",
                cliente_id=cliente.id,
                producto_slug="medalla-circular-deportiva",
                producto_nombre="Medalla circular deportiva",
                cantidad=120,
                estado=EstadoPedido.EN_PRODUCCION,
                total=162000,
                created_at=ahora - timedelta(days=10),
            )
            db.add(pedido)
            db.flush()
            for estado, dias in [
                (EstadoPedido.SOLICITADO, 10),
                (EstadoPedido.EN_COTIZACION, 9),
                (EstadoPedido.COTIZADO, 8),
                (EstadoPedido.EN_PRODUCCION, 5),
            ]:
                db.add(
                    EventoHistorialPedido(
                        pedido_id=pedido.id, estado=estado, fecha=ahora - timedelta(days=dias)
                    )
                )
            print("Pedido demo creado: SOL-DEMO-0001")

        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    main()
