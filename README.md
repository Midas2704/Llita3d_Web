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

2. **Autenticación**: JWT (access token) + hash de contraseña con Argon2id. Los
   usuarios internos (staff) los crea un `SUPERADMIN` vía
   `POST /api/v1/admin/users` (no hay registro público de staff). Los clientes
   del portal (`/mi-cuenta`) se registran ellos mismos vía
   `POST /api/v1/clientes/registro`; son una entidad separada (`Cliente`, sin
   roles RBAC) y su JWT lleva `"type": "cliente"` en vez de `"type": "staff"`,
   para que un token de uno no sirva para endpoints del otro. Ver
   "Preparación para producción" más abajo.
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
- **Backend real (desde "Preparación para producción")**: los formularios de
  `/cotizar` y `/contacto` guardan la solicitud en Postgres vía
  `apps/api` (`POST /api/v1/submissions/cotizacion` y `/contacto`, tabla
  `submissions`), no en un archivo JSON. Sigue pendiente la conversión manual
  de una solicitud `SOL` en un pedido real (ver sección de producción).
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

- **Clientes y pedidos ya viven en Postgres** vía `apps/api` (desde
  "Preparación para producción"). **El catálogo editable (`/admin/catalogo`)
  sigue en JSON local** (`apps/web/.data/`), pendiente de migrar igual que
  CRM/Taller/Inventario/Finanzas/Logística/Marketing (ver esa sección).
- **Autenticación real unificada**: tanto el staff (`/admin`) como los
  clientes (`/mi-cuenta`) inician sesión contra `apps/api` (JWT + Argon2id);
  la cookie de sesión de Next.js guarda ese mismo JWT, no una firma propia.
  Ya no existe `apps/web/lib/staff.ts` ni la sesión HMAC/bcryptjs anterior.
- **Usuarios de staff**: ya no hay una lista fija en código. Un `SUPERADMIN`
  los crea con `POST /api/v1/admin/users` (ver "Preparación para
  producción" para el ejemplo con `curl`).
- **Fotos de producto se guardan como `data:` URL embebidas** en el catálogo
  (sin límite de tamaño impuesto). Falta definir almacenamiento real de
  archivos/imágenes (bucket, CDN) antes de producción.
- **Flujo de estados de pedido es un supuesto razonable**, no una regla de
  negocio aprobada: `SOLICITADO → EN_COTIZACION → COTIZADO → EN_PRODUCCION →
  LISTO → ENTREGADO`, con `CANCELADO` como estado terminal alternativo.
- No hay credenciales demo en el código. Para datos de prueba en desarrollo
  local, ver `apps/api/scripts/seed_dev_data.py`.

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
- Acceso restringido a los roles `SUPERADMIN`, `COMERCIAL` y `CRM`. Los
  enlaces de "Catálogo" y "Pedidos" del panel solo se muestran a
  `SUPERADMIN`/`COMERCIAL`, y los de "Clientes"/"Oportunidades" a los tres
  roles.

**Supuestos / pendientes (a confirmar con el negocio antes de producción):**

- **Clientes ya vive en Postgres** (ver "Preparación para producción").
  **Oportunidades y notas internas siguen en JSON local**
  (`apps/web/.data/`, ignorado por git e efímero en serverless), pendiente
  de migrar a `apps/api` (dominio CRM) igual que
  Taller/Inventario/Finanzas/Logística/Marketing.
- **No existe integración automática** entre los formularios públicos
  (`/cotizar`, `/contacto`, ya en Postgres vía `apps/api`) y la creación de
  oportunidades/pedidos: sigue siendo una conversión manual del equipo
  COMERCIAL. Pendiente decidir si se automatiza.
- **Etapas del pipeline son un supuesto razonable**, no una regla de negocio
  aprobada: `NUEVO → CONTACTADO → COTIZANDO → GANADA/PERDIDA` (estas dos
  últimas, terminales).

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

- **Datos bancarios de ejemplo** en `apps/api/app/api/v1/pedidos.py` (banco,
  cuenta, titular) — reemplazar por los reales cuando exista razón
  social/RUT.
- **Sin pasarela de pago real ni webhook**: la confirmación de pago es
  manual y confía en que el equipo revise el comprobante antes de confirmar.
  Webpay/Mercado Pago siguen deshabilitados tanto en la UI ("Próximamente")
  como en el backend (`METODOS_PAGO_HABILITADOS`, devuelve 422 si se
  intenta usarlos).
- Este panel (`/admin/pedidos`) solo expone la confirmación de pago a
  `SUPERADMIN`/`COMERCIAL`; el backend ya acepta también `ATENCION_CLIENTE`
  y `FINANZAS` si se decide exponerlo más adelante.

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
- Acceso restringido a los roles nuevos `FINANZAS` y `LOGISTICA`, además de
  `SUPERADMIN`/`COMERCIAL` que ya tenían acceso al resto del panel de
  pedidos. Se crean con `POST /api/v1/admin/users` (ver "Preparación para
  producción").

**Supuestos / pendientes (a confirmar con el negocio antes de producción):**

- **Gastos y envíos siguen en JSON local** (`apps/web/.data/`, ignorado por
  git y efímero en serverless). Pedidos (de donde Finanzas calcula los
  ingresos) ya vive en Postgres; falta migrar Finanzas/Logística igual que
  Taller/Inventario/Marketing (ver "Preparación para producción").
- **El envío se crea la primera vez que Logística carga datos para un
  pedido**, no automáticamente al pasar a `LISTO`, porque no todos los
  pedidos requieren despacho (algunos son retiro en taller). A confirmar si
  debería ser automático.
- **Los ingresos se calculan solo a partir de pagos confirmados en Pedidos**,
  no de una contabilidad real (sin conciliación bancaria, sin boletas/DTE).

## Preparación para producción

Trabajo de este PR: integración real del checkout (clientes, pedidos,
cotizaciones/contacto) con Postgres vía `apps/api`, autenticación unificada,
limpieza de credenciales de ejemplo, Docker de producción y evaluación de
hosting. **No es la migración completa de los 9 dominios** — ver qué quedó
en JSON más abajo.

### Qué se integró a Postgres (`apps/api`)

- **Clientes** (`Cliente`, dominio CLI): registro/login/perfil reales con
  Argon2id, endpoints `POST/GET /api/v1/clientes/*`.
- **Pedidos y pagos** (`Pedido`, `EventoHistorialPedido`, `PagoPedido`,
  dominio COM/FIN): todo el ciclo de vida (crear, listar, cambiar estado,
  iniciar pago, confirmar pago) vive en `/api/v1/pedidos/*`. El backend
  vuelve a validar que solo `TRANSFERENCIA` esté habilitada (no basta con
  ocultarlo en la UI).
- **Solicitudes de cotización y contacto** (`Submission`, dominio COM/CRM):
  `/cotizar` y `/contacto` ahora crean un registro en Postgres
  (`/api/v1/submissions/*`) en vez de un archivo JSON.
- **Cuentas de staff reales**: `POST /api/v1/admin/users` (solo
  `SUPERADMIN`) reemplaza la lista fija de 8 cuentas demo. Ejemplo:

  ```bash
  curl -X POST https://api.llita3d.cl/api/v1/admin/users \
    -H "Authorization: Bearer $TOKEN_SUPERADMIN" \
    -H "Content-Type: application/json" \
    -d '{"email":"comercial@llita3d.cl","full_name":"Equipo Comercial","password":"una-clave-larga-y-unica","role":"COMERCIAL"}'
  ```

  Verificado con una prueba de extremo a extremo (`apps/api/tests/test_clientes_pedidos.py`):
  registro/login de cliente, creación de pedido por staff, cotización, pago
  por transferencia, rechazo de Webpay/Mercado Pago, confirmación de pago, y
  creación de un `COMERCIAL` real. Se corrió además manualmente todo el
  flujo a través de las rutas reales de `apps/web` (login admin, registro y
  login de cliente, checkout) contra un Postgres real, sin Docker (ver nota
  de Docker más abajo).

### Qué sigue en JSON local (`apps/web/.data/`) — pendiente

No se migró en este PR, para no arriesgar la calidad de un cambio tan
grande de una sola vez: **catálogo editable, oportunidades/notas internas
(CRM), taller, inventario, finanzas (gastos), logística y marketing**. Todo
sigue funcionando igual que antes (JSON local), con la misma limitación ya
documentada: en un despliegue serverless ese archivo es efímero: en los
Dockerfiles de este repo no lo es (es un volumen/capa del contenedor), pero
tampoco es resiliente a redeploys sin volumen persistente. Migrarlos sigue
el mismo patrón ya usado para Clientes/Pedidos: modelo SQLAlchemy +
migración Alembic + router FastAPI + reemplazar el cuerpo de las funciones
de `apps/web/lib/*.ts` por llamadas a `apiFetch` (manteniendo la misma
firma exportada, como se hizo en `lib/clientes.ts` y `lib/pedidos.ts`, para
no tener que tocar las páginas que ya las consumen).

### Autenticación unificada

- `apps/web/lib/session.ts` guarda el JWT real de `apps/api` en una cookie
  `httpOnly` (una para staff, otra para cliente) y lo valida con `jose`
  usando el mismo `JWT_SECRET` que el backend — ya no hay una firma HMAC
  propia ni `bcryptjs` en el frontend.
- Los tokens llevan `"type": "staff"` o `"type": "cliente"`: un token de
  cliente no puede usarse contra endpoints de staff ni viceversa (cubierto
  por `test_cliente_token_no_accede_a_endpoints_de_staff`).
- Todas las páginas/rutas de `/admin` y `/mi-cuenta` siguen funcionando
  igual (no se tocó ninguna página, solo `lib/clientes.ts`, `lib/pedidos.ts`,
  `lib/submissions.ts`, `lib/session.ts` y las rutas de login/registro).

### Variables de entorno

Ver `.env.example` actualizado. Las nuevas son `CORS_ALLOW_ORIGINS` (backend)
y `API_INTERNAL_URL` (frontend → backend, URL interna de red). `JWT_SECRET`
ahora lo comparten `apps/api` y `apps/web`: debe ser el mismo valor en
ambos servicios.

### Google Analytics (opcional, `apps/web`)

El sitio puede reportar tráfico a Google Analytics 4. Está apagado por
defecto (sin dependencias nuevas, sin ningún script cargado) hasta que se
configure.

Para activarlo, Jefa debe:

1. Entrar a [analytics.google.com](https://analytics.google.com) con su
   cuenta de Google.
2. Crear una propiedad nueva (tipo "Web", GA4) para `llita3d.cl`, si no
   tiene una ya.
3. Copiar el "ID de medición" que entrega (formato `G-XXXXXXXXXX`).
4. Pegarlo en `NEXT_PUBLIC_GA_MEASUREMENT_ID` del `.env` del servidor y
   volver a desplegar (`docker compose -f docker-compose.prod.yml up -d --build`):
   es una variable `NEXT_PUBLIC_*`, se inyecta en el bundle del navegador en
   build time (ver `args` del servicio `web` en `docker-compose.prod.yml`),
   no basta con cambiar el `.env` en caliente.

El componente (`apps/web/components/GoogleAnalytics.tsx`) también respeta
"Do Not Track" del navegador: si el visitante lo tiene activado, no carga
el script aunque la variable esté puesta. También se puede ver un resumen
y el link directo a Google Analytics desde `/admin/reportes` (sección
"Analítica web").

### Notificaciones push del navegador (PWA, opcional)

El cliente puede recibir un aviso del navegador cuando su pedido cambia de
estado (cotización lista, en producción, listo, pago confirmado, etc.) sin
depender de email ni WhatsApp. Apagado por defecto: sin las llaves VAPID, el
botón "Activar notificaciones" de `/mi-cuenta/perfil` no aparece y
`enviar_push_cliente()` (`apps/api/app/core/push.py`) solo loguea en consola.

Para activarlo:

1. Generar el par de llaves VAPID con `npx web-push generate-vapid-keys`
   (no requiere cuenta ni credenciales externas).
2. Pegar la llave privada en `VAPID_PRIVATE_KEY` (backend, nunca se envía al
   navegador) y la pública en `VAPID_PUBLIC_KEY` y
   `NEXT_PUBLIC_VAPID_PUBLIC_KEY` (esta última se inyecta en el bundle del
   navegador en build time, igual que `NEXT_PUBLIC_GA_MEASUREMENT_ID`: hace
   falta reconstruir el contenedor `web`, no basta con cambiar el `.env` en
   caliente).
3. Ajustar `VAPID_CLAIMS_SUB` si se quiere otro contacto de abuso (por
   defecto `mailto:contacto@llita3d.cl`).

Piezas: `apps/web/app/manifest.ts` (manifest de la PWA) y
`apps/web/public/sw.js` (service worker mínimo, solo recibe el push y abre
`/mi-cuenta` al hacer clic; no cachea nada, así que no cambia el
comportamiento normal del sitio sin conexión). La suscripción del navegador
se guarda en la tabla `push_subscriptions` (`POST`/`DELETE
/api/v1/clientes/push-subscription`); si el navegador reporta que una
suscripción ya no es válida (410 Gone), queda marcada `activo=False` en vez
de reintentarse.

### Docker de producción

- `apps/api/Dockerfile.prod` y `apps/web/Dockerfile.prod` (build multi-stage,
  `output: "standalone"` en Next.js, usuario no-root).
- `docker-compose.prod.yml`: sin puertos de Postgres expuestos, healthchecks,
  y un servicio `cloudflared` para publicar `web` por Cloudflare Tunnel sin
  abrir puertos 80/443 en el servidor (ver pasos de despliegue). Si se
  prefiere terminar TLS en el propio servidor, reemplazar ese servicio por
  Caddy/nginx + certbot.
- **Limitación de esta sesión**: el entorno donde se preparó este PR no
  tiene salida de red hacia `deb.debian.org`/apt dentro de contenedores
  Docker, así que no se pudo correr `docker compose -f docker-compose.prod.yml up --build`
  completo aquí. Se validó en cambio: (1) la imagen Python base y Node
  Alpine se descargan y corren bien, (2) todo el backend y el flujo
  completo cliente→pedido→pago se probó con Postgres real + `uvicorn` +
  `next dev` fuera de Docker (incluyendo las migraciones `alembic upgrade
  head`), y (3) `npm run build`/`npm run lint`/`pytest`/`ruff` pasan todos.
  Antes de desplegar, conviene correr `docker compose -f docker-compose.prod.yml up --build`
  una vez en un entorno con acceso normal a internet para confirmar que el
  build de ambas imágenes también funciona ahí (debería, ya que usan
  paquetes estándar de `apt`/`npm`, pero no quedó verificado en esta sesión).

### Hosting: decisión — Hetzner Cloud

Jefa eligió **Hetzner Cloud**. Plan recomendado: **CAX11** (Arm64/Ampere,
2 vCPU, 4 GB RAM, 40 GB SSD NVMe, desde ~€6.49/mes, ~US$7/mes,
[hetzner.com/cloud](https://www.hetzner.com/cloud/)) con **Ubuntu 22.04
LTS**. Es más que suficiente para Postgres+FastAPI+Next.js en un negocio de
tráfico bajo/medio; si el panel admin se siente lento con varios usuarios de
staff a la vez, subir de tamaño es un cambio de plan sin tocar nada del
despliegue.

**Nota Arm64**: al ser CAX11 un servidor Arm (no x86/amd64), se verificaron
las imágenes base de `docker-compose.prod.yml` y los `Dockerfile.prod`:
`python:3.12-slim`, `node:20-alpine` y `postgres:16-alpine` son imágenes
multi-arquitectura oficiales (publican variante `linux/arm64`), igual que
`cloudflare/cloudflared:latest`. No se necesita ningún cambio en el código
ni en los Dockerfiles para correr en Arm64; Docker descarga automáticamente
la variante correcta según la arquitectura del servidor.

Se descartaron plataformas serverless puras (Vercel, Netlify, etc.) porque
el backend necesita un proceso FastAPI persistente y Postgres con
conexiones largas, no funciones serverless. Railway queda como alternativa
si en el futuro se prefiere pagar más por cero administración de sistema
operativo.

### Pasos exactos de despliegue (Hetzner Cloud + Cloudflare Tunnel)

1. **Crear el servidor en Hetzner Cloud**:
   - Entrar a [console.hetzner.cloud](https://console.hetzner.cloud) →
     crear proyecto → "Add Server" → ubicación **Falkenstein, Alemania**
     (los servidores Arm64/CAX empezaron ahí; Hetzner los va sumando a otras
     ubicaciones, confirmar disponibilidad al momento de crear el servidor),
     imagen **Ubuntu 22.04**, tipo **CAX11** (categoría "Shared vCPU — Arm64",
     ajustar tamaño según tráfico real, ver arriba), agregar una clave SSH
     propia (recomendado, en vez de contraseña).
   - Al crearlo, Hetzner entrega una IP pública. Conectarse por SSH y
     aplicar actualizaciones del sistema:
     ```bash
     ssh root@<ip-del-servidor>
     apt-get update && apt-get upgrade -y
     ```
   - (Recomendado) crear un usuario sin privilegios de root para operar el
     servidor en vez de usar `root` directamente, y habilitar el firewall
     básico (`ufw allow OpenSSH && ufw enable`) ya que Cloudflare Tunnel no
     necesita abrir los puertos 80/443. Hetzner también ofrece un Firewall
     gestionado desde la consola (Networking > Firewalls) como capa extra.
2. **Instalar Docker Engine y el plugin Compose** (Ubuntu 22.04):
   ```bash
   curl -fsSL https://get.docker.com | sh
   apt-get install -y docker-compose-plugin
   ```
3. **Clonar el repo y configurar `.env`**:
   ```bash
   git clone https://github.com/Midas2704/Llita3d_Web.git && cd Llita3d_Web
   cp .env.example .env
   # Editar .env: POSTGRES_PASSWORD, JWT_SECRET (openssl rand -hex 32),
   # SEED_ADMIN_PASSWORD, CORS_ALLOW_ORIGINS=https://llita3d.cl,
   # NEXT_PUBLIC_API_URL=https://api.llita3d.cl, PUBLIC_WEB_URL=https://llita3d.cl,
   # API_PUBLIC_URL=https://api.llita3d.cl (si se expone la API directamente),
   # más las credenciales de Mercado Pago/Flow/OpenAI que ya estén listas
   # (dejarlas vacías si aún no — las funciones quedan como "Próximamente").
   ```
4. **Crear el túnel de Cloudflare** (una sola vez, desde el dashboard):
   Cloudflare Zero Trust → Networks → Tunnels → "Create a tunnel" → tipo
   "Docker" → copiar el `TUNNEL_TOKEN` a `.env`. En la configuración del
   túnel, agregar una ruta pública: hostname `llita3d.cl` (y `api.llita3d.cl`
   si se quiere exponer la API directamente) → servicio `http://web:3000`
   (y `http://api:8000` para el subdominio de la API).
5. **Levantar el stack**:
   ```bash
   docker compose -f docker-compose.prod.yml up -d --build
   ```
   Las migraciones corren solas al iniciar `api`
   (`alembic upgrade head`, ver `apps/api/Dockerfile.prod`).
6. **Primer login y cuentas de staff reales**: entrar a `https://llita3d.cl/admin/login`
   con `admin@llita3d.cl` / el `SEED_ADMIN_PASSWORD` elegido, y crear ahí
   mismo (por API, ver ejemplo de `curl` más arriba) una cuenta por cada rol
   que el equipo necesite (`COMERCIAL`, `CRM`, `PRODUCCION`, etc.) con
   contraseñas propias — no quedan credenciales de ejemplo en el código.
7. **DNS**: con Cloudflare Tunnel no hace falta crear registros A/AAAA
   manualmente — el túnel los gestiona al agregar la ruta pública (paso 4).
   Si se prefiere no usar Tunnel, apuntar `llita3d.cl` (registro A/AAAA, o
   CNAME si el proveedor lo soporta) a la IP del VPS de Hetzner con proxy
   de Cloudflare activado, y usar Caddy/nginx + certbot en vez del servicio
   `cloudflared`.
8. **Backups**: el volumen `postgres_data` no se respalda solo. Como mínimo,
   programar un `pg_dump` diario (cron) a un bucket externo (o al servicio
   de snapshots/backups de Hetzner, si se contrata) antes de recibir
   pedidos/pagos reales.
9. **Verificación post-despliegue**: confirmar que `docker compose -f
   docker-compose.prod.yml ps` muestra los 4 servicios healthy, que
   `https://llita3d.cl` carga el sitio y que `https://llita3d.cl/admin/login`
   permite entrar con el `SEED_ADMIN_PASSWORD`. Revisar logs con
   `docker compose -f docker-compose.prod.yml logs -f api web` si algo falla.
