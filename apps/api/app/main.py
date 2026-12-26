from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.v1 import (
    admin,
    auth,
    bundles,
    calculadora,
    calificaciones,
    catalogo,
    clientes,
    configuracion,
    crm,
    drops,
    eventos,
    favoritos,
    fidelizacion,
    finanzas,
    ia_diseno,
    logistica,
    marca,
    marketing,
    misiones,
    nosotros,
    pedidos,
    portafolio,
    puntos,
    stock_figuras,
    submissions,
    taller,
    tarifas,
    tarifas_dinamicas,
    tiers,
    ugc,
    webhooks,
)
from app.core.config import settings

app = FastAPI(title="Llita 3D API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_allow_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.upload_dir), name="uploads")

app.include_router(auth.router, prefix="/api/v1")
app.include_router(admin.router, prefix="/api/v1")
# misiones.router define rutas literales bajo /clientes/misiones/...: debe
# registrarse antes que clientes.router, que tiene rutas dinámicas como
# GET /clientes/{cliente_id} que de otro modo las capturarían primero.
app.include_router(misiones.router, prefix="/api/v1")
# ugc.router declara rutas exactas bajo /clientes/mis-fotos; debe registrarse
# antes que clientes.router para que no la capture GET/{cliente_id}.
app.include_router(ugc.router, prefix="/api/v1")
app.include_router(clientes.router, prefix="/api/v1")
app.include_router(pedidos.router, prefix="/api/v1")
app.include_router(submissions.router, prefix="/api/v1")
app.include_router(calculadora.router, prefix="/api/v1")
app.include_router(calificaciones.router, prefix="/api/v1")
app.include_router(favoritos.router, prefix="/api/v1")
app.include_router(portafolio.router, prefix="/api/v1")
app.include_router(webhooks.router, prefix="/api/v1")
app.include_router(catalogo.router, prefix="/api/v1")
app.include_router(catalogo.router_tienda, prefix="/api/v1")
app.include_router(bundles.router, prefix="/api/v1")
app.include_router(crm.router, prefix="/api/v1")
app.include_router(taller.router, prefix="/api/v1")
app.include_router(taller.router_inventario, prefix="/api/v1")
app.include_router(finanzas.router, prefix="/api/v1")
app.include_router(logistica.router, prefix="/api/v1")
app.include_router(logistica.router_envios, prefix="/api/v1")
app.include_router(marketing.router, prefix="/api/v1")
app.include_router(configuracion.router, prefix="/api/v1")
app.include_router(tarifas.router, prefix="/api/v1")
app.include_router(tarifas_dinamicas.router, prefix="/api/v1")
app.include_router(ia_diseno.router, prefix="/api/v1")
app.include_router(marca.router, prefix="/api/v1")
app.include_router(nosotros.router, prefix="/api/v1")
app.include_router(drops.router, prefix="/api/v1")
app.include_router(drops.router_admin, prefix="/api/v1")
app.include_router(stock_figuras.router, prefix="/api/v1")
app.include_router(fidelizacion.router, prefix="/api/v1")
app.include_router(eventos.router, prefix="/api/v1")
app.include_router(puntos.router, prefix="/api/v1")
app.include_router(puntos.router_admin, prefix="/api/v1")
app.include_router(tiers.router, prefix="/api/v1")


@app.get("/api/v1/health")
def health() -> dict:
    return {"status": "ok"}
