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

## Portal cliente (`/mi-cuenta`) y panel admin/moderador (`/admin`)

Avance sobre E06 (portal) y el módulo transversal ADM, construido directamente
en `apps/web` como demo funcional mientras no exista la integración real con
`apps/api`. Incluye animaciones con `framer-motion` (hero, transición entre
páginas, listas que aparecen en cascada) para que la web se sienta más
dinámica.

- **Portal cliente** (`/mi-cuenta`): login, registro, resumen de pedidos,
  historial con línea de tiempo por pedido (`/mi-cuenta/pedidos/[id]`) y
  edición de perfil.
- **Panel admin/moderador** (`/admin`): login propio, gestión de catálogo
  (crear/editar/eliminar productos, subir fotos, descripciones) y gestión de
  todos los pedidos (ver detalle, cambiar estado, agregar nota y total).
  Acceso restringido a los roles `SUPERADMIN` y `COMERCIAL`.

**Supuestos / pendientes (a confirmar con el negocio antes de producción):**

- **Sin backend real todavía.** Clientes, pedidos y catálogo editable se
  guardan en archivos JSON locales (`apps/web/.data/`, ignorado por git),
  igual que los formularios de `/cotizar` y `/contacto`. Hay que reemplazarlo
  por `apps/api` (dominios CRM/PRO/INV) antes de producción; en despliegue
  serverless ese archivo es efímero.
- **Autenticación de clientes es una demo propia** (sesión firmada con HMAC,
  contraseñas con `bcryptjs`), separada del JWT+Argon2id de `apps/api`
  porque ese backend solo define RBAC para roles internos, no para clientes
  finales. Hay que decidir si el login de clientes vive en `apps/api` o en
  un servicio aparte.
- **Usuarios de staff del panel admin son una lista fija en código**
  (`apps/web/lib/staff.ts`, 1 `SUPERADMIN` + 1 `COMERCIAL`, password demo
  `Llita123`), no está conectada al RBAC real de `apps/api/app/models/rbac.py`.
  Pendiente integrar login contra ese backend.
- **Fotos de producto se guardan como `data:` URL embebidas** en el catálogo
  (sin límite de tamaño impuesto). Falta definir almacenamiento real de
  archivos/imágenes (bucket, CDN) antes de producción.
- **Flujo de estados de pedido es un supuesto razonable**, no una regla de
  negocio aprobada: `SOLICITADO → EN_COTIZACION → COTIZADO → EN_PRODUCCION →
  LISTO → ENTREGADO`, con `CANCELADO` como estado terminal alternativo.
- Credenciales demo: cliente `camila@example.com` / `Llita123`; admin
  `admin@llita3d.cl` o `comercial@llita3d.cl` / `Llita123`.

## Módulo CRM (`/admin/clientes`, `/admin/oportunidades`) — E03

Gestión de clientes y pipeline de oportunidades/cotizaciones (dominio CRM de
la especificación), agregado al mismo panel admin de E06.

- **Clientes** (`/admin/clientes`): listado de clientes del portal con su
  cantidad de pedidos, y ficha por cliente (`/admin/clientes/[id]`) con datos
  de contacto, historial de pedidos, oportunidades asociadas y notas internas
  (solo visibles para el equipo, nunca para el cliente).
- **Pipeline de oportunidades** (`/admin/oportunidades`): tablero por etapa
  (`Nuevo lead → Contactado → Cotizando → Ganada/Perdida`), alta manual de
  oportunidades y detalle con línea de tiempo y formulario para cambiar de
  etapa, agregar nota y valor estimado.
- Acceso restringido a los roles `SUPERADMIN`, `COMERCIAL` y `CRM` (se agregó
  este último rol a `apps/web/lib/staff.ts`). Los enlaces de "Catálogo" y
  "Pedidos" del panel solo se muestran a `SUPERADMIN`/`COMERCIAL`, y los de
  "Clientes"/"Oportunidades" a los tres roles.

**Supuestos / pendientes (a confirmar con el negocio antes de producción):**

- **Sin backend real todavía**, igual que el resto del panel: oportunidades y
  notas internas se guardan en `apps/web/.data/` (JSON local, ignorado por
  git e efímero en serverless). Falta reemplazarlo por `apps/api` (dominio
  CRM) antes de producción.
- **No existe integración automática** entre los formularios públicos
  (`/cotizar`, `/contacto`, que hoy solo guardan en `apps/web/lib/submissions.ts`)
  y la creación de oportunidades: la semilla de datos de ejemplo solo ilustra
  cómo se vería ese flujo. Pendiente decidir si esa integración se hace en
  `apps/web` o en `apps/api`.
- **Etapas del pipeline son un supuesto razonable**, no una regla de negocio
  aprobada: `NUEVO → CONTACTADO → COTIZANDO → GANADA/PERDIDA` (estas dos
  últimas, terminales).
- Credenciales demo adicionales: CRM `crm@llita3d.cl` / `Llita123`.

## Checkout y pago (`/mi-cuenta/pedidos/[id]/pago`, `/admin/pedidos/[id]`) — E05

Flujo de pago sobre una cotización ya aprobada: el cliente elige método de
pago y recibe instrucciones; el equipo confirma el pago recibido antes de
pasar el pedido a producción.

- **Estados de pedido**, ampliando el flujo de `apps/web/lib/estados.ts`:
  `SOLICITADO → EN_COTIZACION → COTIZADO → PENDIENTE_PAGO → PAGADO →
  EN_PRODUCCION → LISTO → ENTREGADO`, con `RECHAZADO` (tras `COTIZADO`) y
  `CANCELADO` como estados terminales alternativos.
- **Aprobar/rechazar cotización y fijar precio**: el `COMERCIAL`/`SUPERADMIN`
  lo hace desde `/admin/pedidos/[id]` con el mismo formulario de cambio de
  estado que ya existía (`COTIZADO` + total, o `RECHAZADO`).
- **Checkout del cliente** (`/mi-cuenta/pedidos/[id]/pago`): solo disponible
  si el pedido está `COTIZADO`. El cliente elige método de pago
  (`apps/web/lib/pagos.ts` → `procesarPago()`) y el pedido pasa a
  `PENDIENTE_PAGO` con instrucciones de pago.
- **Transferencia bancaria** es el único método habilitado por ahora
  (`METODOS_PAGO_HABILITADOS` en `apps/web/lib/estados.ts`). Webpay
  (Transbank) y Mercado Pago ya aparecen en la UI pero deshabilitados
  ("Próximamente"): `procesarPago()` tiene un `TODO` claro para conectar el
  SDK real cuando existan RUT/razón social y credenciales.
- **Confirmación de pago**: manual, desde `/admin/pedidos/[id]`
  (`ConfirmarPagoForm`), porque no hay pasarela/webhook real todavía. Pasa el
  pedido a `PAGADO`.
- **Historial de pagos**: se muestra como parte del seguimiento normal del
  pedido (línea de tiempo con los eventos `PENDIENTE_PAGO`/`PAGADO`) más un
  panel de detalle del pago (método, monto, referencia, instrucciones,
  confirmación), tanto en `/mi-cuenta` como en `/admin/pedidos`.

**Supuestos / pendientes (a confirmar con el negocio antes de producción):**

- **Datos bancarios de ejemplo** en `apps/web/lib/pagos.ts` (banco, cuenta,
  titular) — reemplazar por los reales cuando exista razón social/RUT.
- **Sin pasarela de pago real ni webhook**: la confirmación de pago es
  manual y confía en que el equipo revise el comprobante antes de confirmar.
- No existe un rol `FINANZAS` propio en este panel todavía (ver
  `apps/web/lib/staff.ts`); la confirmación de pago usa los mismos roles que
  el resto de `/admin/pedidos` (`SUPERADMIN`, `COMERCIAL`).

## Finanzas y logística (`/admin/finanzas`, `/admin/logistica`) — E07

Vista financiera básica sobre los pedidos ya pagados, registro manual de
gastos y gestión de envíos, agregadas al mismo panel admin.

- **Finanzas** (`/admin/finanzas`): ingresos derivados de los pagos ya
  confirmados en Pedidos (E05, `pedido.pago.confirmadoEn`), gastos de entrada
  manual (`FILAMENTO`/`INSUMO`/`SERVICIO`/`OTRO`), flujo de caja simple
  agrupado por mes y exportación a CSV de todos los movimientos
  (`/api/admin/finanzas/export`). **Sin integración contable real ni emisión
  de DTE** (pendiente RUT/razón social del negocio).
- **Logística** (`/admin/logistica`): lista los pedidos `LISTO`/`ENTREGADO`
  (o cualquiera que ya tenga un envío registrado) y permite asignar
  transportista, número de tracking y estado de envío
  (`PREPARANDO → EN_CAMINO → ENTREGADO`, con `DEVUELTO` como estado
  alternativo). El estado y los datos de envío se reflejan en
  `/mi-cuenta/pedidos/[id]` para que el cliente los vea.
- Acceso restringido a los roles nuevos `FINANZAS` y `LOGISTICA` (agregados a
  `apps/web/lib/staff.ts`), además de `SUPERADMIN`/`COMERCIAL` que ya tenían
  acceso al resto del panel de pedidos.

**Supuestos / pendientes (a confirmar con el negocio antes de producción):**

- **Sin backend real todavía**: gastos y envíos se guardan en
  `apps/web/.data/` (JSON local, ignorado por git y efímero en serverless),
  igual que el resto de los módulos del panel. Falta reemplazarlo por
  `apps/api` (dominios FIN/LOG) antes de producción.
- **El envío se crea la primera vez que Logística carga datos para un
  pedido**, no automáticamente al pasar a `LISTO`, porque no todos los
  pedidos requieren despacho (algunos son retiro en taller). A confirmar si
  debería ser automático.
- **Los ingresos se calculan solo a partir de pagos confirmados en Pedidos**,
  no de una contabilidad real (sin conciliación bancaria, sin boletas/DTE).
- Credenciales demo adicionales: Finanzas `finanzas@llita3d.cl` / `Llita123`,
  Logística `logistica@llita3d.cl` / `Llita123`.
