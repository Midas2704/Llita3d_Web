# Llita 3D Web

Plataforma híbrida (e-commerce + gestión interna) para el negocio de impresión 3D Llita 3D (marca Azul Tech).

Entrega **E01 — Fundamentos técnicos**: repo, Docker, CI básico, base de datos con migraciones iniciales, autenticación con RBAC (9 roles).

## Stack

- `apps/web`: Next.js 14 + React + TypeScript (sitio público/portal, futuras entregas E02+)
- `apps/api`: FastAPI (Python) + SQLAlchemy + Alembic
- `postgres`: base de datos
- Docker Compose para desarrollo local

## Supuestos de E01 (a confirmar con el negocio)

1. **Roles RBAC (9)**, uno por dominio funcional del documento de especificación, más superadmin:
   - `SUPERADMIN` — control total, gestión de seguridad/roles (dominio ADM)
   - `COMERCIAL` — catálogo/ventas (dominio COM)
   - `ATENCION_CLIENTE` — atención y cotizaciones (dominio CLI)
   - `CRM` — relación y seguimiento de clientes (dominio CRM)
   - `PRODUCCION` — taller/órdenes de impresión (dominio PRO)
   - `INVENTARIO` — stock e insumos (dominio INV)
   - `FINANZAS` — pagos/facturación (dominio FIN)
   - `LOGISTICA` — despachos/entregas (dominio LOG)
   - `MARKETING` — campañas/BI (dominio MKT)

   Si el negocio define roles distintos, se ajustan en `apps/api/app/models/rbac.py` y la migración.

2. **Autenticación**: JWT (access token) + hash de contraseña con Argon2id, sin registro público (los usuarios internos los crea un SUPERADMIN). El checkout/cliente público (E05) usará otro flujo, no cubierto aquí.
3. **Multi-tenant**: no aplica, negocio único.
4. **No hay decisiones de negocio pendientes resueltas** (pasarela de pago, dominio/hosting, razón social) — fuera del alcance de E01.

## Desarrollo local

```bash
cp .env.example .env
docker compose up --build
```

- Web: http://localhost:3000
- API: http://localhost:8000/docs
- Postgres: localhost:5432

Las migraciones corren automáticamente al levantar el contenedor `api` (`alembic upgrade head`).

### Usuario superadmin inicial

La migración `0002` crea un usuario `admin@llita3d.cl` con rol `SUPERADMIN` y contraseña temporal definida por la variable de entorno `SEED_ADMIN_PASSWORD` (ver `.env.example`). Cambiarla en el primer login.
