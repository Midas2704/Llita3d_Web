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

## Entrega E02 — Web pública y captación

`apps/web` incluye el sitio público: catálogo de productos (`/catalogo`,
`/catalogo/[categoria]`, `/producto/[slug]`), cotizador personalizado
(`/cotizar`), portafolio de trabajos (`/portafolio`, `/portafolio/[slug]`)
y formulario de contacto (`/contacto`). Usa Tailwind CSS y datos de ejemplo
(`apps/web/data/`) mientras no exista integración con `apps/api`.

Supuestos y pendientes de E02:

- **Catálogo y portafolio con contenido de prueba** (sin fotos ni precios
  reales); falta el banco de imágenes definitivo del negocio.
- **El "cotizador" es un formulario de solicitud (lead), no una calculadora
  de precio automática.** Genera una referencia `SOL-...` y confirma
  recepción, según la regla de negocio DEP-02 (un admin cotiza después con
  producción/materiales/tiempos). Evita anticiparse a reglas de negocio aún
  no resueltas (método de pesaje, variantes SKU).
- **Sin backend aún**: los formularios de `/cotizar` y `/contacto`
  (`apps/web/app/api/*`) guardan las solicitudes en un archivo JSON local
  (`apps/web/.data/`, ignorado por git) solo como placeholder de desarrollo.
  Debe reemplazarse por la integración real con `apps/api` (creación de
  solicitud `SOL` en el dominio CRM) antes de producción; en un despliegue
  serverless ese archivo es efímero.
- **Carga de logos/imágenes de referencia (RF-WEB-COT-004) no completa**: el
  campo de archivo existe en la UI pero no persiste el archivo (falta
  definir almacenamiento de archivos).
- **Datos de contacto (teléfono, redes, correo) de ejemplo**, pendientes de
  confirmar con el negocio.

### Desarrollo local de `apps/web`

```bash
cd apps/web
npm install
npm run dev
```
