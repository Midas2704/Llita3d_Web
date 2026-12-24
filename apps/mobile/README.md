# Llita3D Pedidos (app móvil)

App Android nativa de staff para gestionar pedidos, inventario de filamentos
y el taller, con notificaciones push y UI profesional (tema oscuro, tokens
de marca, tipografía Inter, animaciones con Reanimated).

Construida con [Expo](https://expo.dev) (React Native + TypeScript) y
[Expo Router](https://docs.expo.dev/router/introduction/). Habla directo con
la misma API FastAPI que usa `apps/web` (`apps/api`), vía JWT.

## Qué incluye

- **Diseño** (`src/theme/tokens.ts`): azul de marca `#2F8AF8` (el mismo
  `--primary` de `apps/web` y de los emails de `apps/api/app/services/email.py`),
  tipografía Inter (`@expo-google-fonts/inter`), ícono y splash con el
  isotipo real (`apps/web/public/logo-icon.jpg`), transiciones con
  `react-native-reanimada`.
- **Selector de tema** (`src/theme/ThemeContext.tsx`, botón en Perfil):
  alterna entre el tema oscuro (`#0A0A0F`) y un tema pastel (rosa, celeste,
  verde menta y morado suave, rotados entre tarjetas consecutivas en vez de
  un solo color plano), persistido en `AsyncStorage`. Las pantallas calculan
  sus estilos con `useThemeColors()` en vez de tener los colores fijos.
- **Navegación por tabs** (`app/(app)/_layout.tsx`): Inicio, Pedidos, Taller,
  Inventario, Perfil, con íconos (`@expo/vector-icons`).
- **Dashboard** (`app/(app)/index.tsx`): resumen del día (pedidos nuevos hoy,
  pendientes de cotizar, pagos por confirmar, en producción), calculado
  client-side sobre `GET /pedidos`.
- **Login** (`app/login.tsx`): `POST /api/v1/auth/login`, guarda el JWT con
  `expo-secure-store` (Keystore de Android, no AsyncStorage plano).
- **Gestión de pedidos** (`app/(app)/pedidos/`): tabs de estado agrupado
  (Todos/Nuevos/En proceso/Listos/Entregados), búsqueda por número o cliente
  con debounce, pull-to-refresh, skeletons de carga, pantalla de reintento en
  error de red. Detalle con historial, cambio de estado con confirmación,
  botón directo a WhatsApp del cliente (busca el teléfono por email contra
  `GET /clientes`, porque `PedidoResponse` no lo expone), aprobar/rechazar
  cotización, y confirmar pago con comprobante (cámara o galería vía
  `expo-image-picker`, sube a `POST /pedidos/{id}/confirmar-pago`).
- **Crear pedido manual** (`app/(app)/pedidos/nuevo.tsx`): búsqueda de
  cliente con debounce sobre `GET /clientes`; si no existe, aviso con botón
  para copiar el link de registro (`llita3d.cl/mi-cuenta`) — el backend solo
  acepta un pedido para un cliente **ya registrado**, no hay endpoint para
  crear clientes nuevos desde el staff todavía.
- **Taller** (`app/(app)/taller.tsx`) e **Inventario**
  (`app/(app)/inventario.tsx`): órdenes activas con impresora/tiempo estimado
  y stock de filamentos con alerta de stock bajo en rojo. Solo visibles para
  los roles que el backend ya exige (`ROLES_TALLER`/`ROLES_INVENTARIO` en
  `apps/api/app/api/v1/taller.py`); otro rol ve un aviso en vez de forzar un
  403.
- **Perfil** (`app/(app)/perfil.tsx`): usuario, roles, cerrar sesión
  (`POST /auth/logout`).
- **Notificaciones push** (Expo push, ver abajo).
- **Calidad**: skeletons en listas, pantalla de reintento en error de red,
  haptic feedback (`expo-haptics`) en acciones importantes, safe area
  insets (`react-native-safe-area-context`, ya incluido por Expo Router).

## Notificaciones push

Implementadas de punta a punta, sin SDK pesado (httpx directo a
`https://api.expo.io/v2/push/send`, mismo patrón "best-effort" que
`apps/api/app/services/email.py`: nunca bloquea el flujo si Expo falla).

- **Backend**: tabla `push_tokens_staff` (migración
  `apps/api/alembic/versions/0035_push_tokens_staff.py`), endpoint
  `POST /api/v1/push/registrar` (staff autenticado), servicio
  `apps/api/app/services/push.py`. Se dispara al crear un pedido
  (`POST /pedidos`) y al confirmar un pago (`confirmar-pago`, `pagos/manual`
  y el webhook de Mercado Pago).
- **App**: `expo-notifications` pide permiso, obtiene el Expo push token y
  lo registra contra el endpoint nuevo al iniciar sesión
  (`src/notifications/usePushNotifications.ts`). Tocar la notificación
  navega al detalle del pedido (usa `pedidoId` en el payload).
- Expo no exige credenciales para `/v2/push/send`, a diferencia de Resend en
  `email.py`: no hace falta ninguna variable de entorno nueva.

## Calendario, temporizador de impresión y "estación de campo"

- **Calendario del teléfono** (`src/lib/calendario.ts`, `expo-calendar`): pide
  permiso y crea eventos en el calendario nativo de Android (crea un
  calendario local propio "Llita.3D" si no hay ninguno modificable). Usado
  desde el detalle de pedido (botón "Agregar a mi calendario": como
  `PedidoResponse` no trae una fecha de entrega, se pide "en cuántas horas"
  para estimarla, y se puede ajustar la hora exacta después en el propio
  calendario) y desde el Temporizador de impresión.
- **Temporizador de impresión** (tab "Temporizador",
  `app/(app)/temporizador.tsx`, lógica en `src/lib/temporizador.ts`): se
  indica el nombre del trabajo, las unidades totales, las horas que toma una
  placa/lote y el margen de aviso (guardado como preferencia). Calcula
  cuántos lotes hacen falta según la capacidad de la impresora elegida
  (`unidades / capacidadPorLote`, redondeado hacia arriba) y el tiempo total
  (`lotes × horas por lote`), muestra un countdown en vivo hasta la hora de
  término, y programa una notificación local (`expo-notifications`, sin
  servidor, independiente de las push del backend) por cada cambio de placa,
  con el margen configurado. El temporizador se guarda con timestamps
  absolutos en `AsyncStorage`, así que sobrevive a cerrar la app. Se puede
  "vincular a un pedido" en producción: si ese pedido ya tiene una orden de
  taller real (`GET /taller`), el tiempo total calculado se guarda ahí vía
  `PATCH /taller/{id}` (`tiempoEstimadoHoras`) — si todavía no la tiene
  (pedido no pasado a "En producción"), se avisa en vez de forzarlo.
- **Configuración de máquinas** (Perfil → "Configurar impresoras",
  `app/(app)/maquinas.tsx`, datos en `src/lib/maquinas.ts`): lista editable
  de impresoras y su capacidad por lote, guardada en `AsyncStorage` (sin
  backend). Viene con "Bambu Lab A1 #1" y "#2" de semilla porque son las que
  ya existen como texto libre en `OrdenTaller.impresora`
  (`apps/api/app/models/produccion.py` no define un enum de máquinas).

### Widget de pantalla de inicio: no implementado, y por qué

Se evaluó un widget Android nativo dentro de este proyecto Expo managed
(p. ej. `react-native-android-widget`), pero ese paquete exige
`expo >= 54.0.0` y esta app está en SDK 52 — instalarlo habría forzado
actualizar el SDK completo de Expo sin poder probar un build nativo en este
sandbox (sin dispositivo Android, sin cuenta EAS). También se probó
`expo-quick-actions` (atajos al mantener presionado el ícono, la alternativa
más liviana dentro de Expo managed) pero su `package.json` solo expone
subrutas (`expo-quick-actions/router`) vía el campo `exports`, que el
`moduleResolution: "node"` de este proyecto (heredado de `expo/tsconfig.base`)
no resuelve — forzarlo habría significado cambiar la resolución de módulos
de todo el proyecto para un paquete que tampoco se puede verificar
funcionando sin un build nativo real. En vez de forzar ninguna de las dos,
se dejó sin implementar: la alternativa práctica mientras tanto es abrir la
tab "Temporizador" o "Taller" directamente, que ya quedan a un toque en la
barra inferior.

## No incluido todavía

- Crear clientes nuevos desde la app (ver limitación arriba).
- Widget de pantalla de inicio nativo (ver sección de arriba).
- Sistema de tarjeta virtual de fidelización (quedó fuera del alcance de
  este rediseño; pendiente como funcionalidad aparte).

## Requisitos

- Node.js 20+
- Cuenta gratuita en [expo.dev](https://expo.dev) (para EAS Build)
- `npm i -g eas-cli` (o usar `npx eas-cli`)

## Desarrollo local

```bash
cd apps/mobile
npm install
cp .env.example .env   # ya apunta a https://api.llita3d.cl
npx expo start
```

Para probar contra la API local (`apps/api` en `docker compose up`) en vez de
producción, cambia `EXPO_PUBLIC_API_URL` en `.env` a la URL de tu máquina en
la red local (no `localhost`, porque el celular/emulador no es el mismo host):
por ejemplo `http://192.168.1.50:8000`.

## Generar el APK con EAS Build (sin Android Studio)

1. Entra a tu cuenta de Expo: `npx eas login`
2. Si es la primera vez en este proyecto, enlázalo a un proyecto EAS:
   ```bash
   npx eas init
   ```
   Esto reemplaza `REEMPLAZAR_CON_EAS_PROJECT_ID` en `app.json` con el id real.
3. Genera un APK instalable directo (perfil `preview`, pensado para repartir
   el archivo a mano, sin pasar por Play Store):
   ```bash
   npx eas build --platform android --profile preview
   ```
4. Cuando termine, EAS entrega un link de descarga del `.apk`. Se instala en
   el celular habilitando "Instalar apps de fuentes desconocidas" para el
   navegador o el gestor de archivos que se use para abrirlo.

Para una versión que sí se suba a Google Play (formato `.aab`), usa el perfil
`production`:

```bash
npx eas build --platform android --profile production
```

Ambos perfiles ya fijan `EXPO_PUBLIC_API_URL=https://api.llita3d.cl` en
`eas.json`, así que el APK generado apunta siempre a la API real salvo que se
cambie ese valor.

**Notificaciones push en un build real**: la app usa el proyecto EAS
(`extra.eas.projectId` en `app.json`) para pedir el Expo push token. Hasta no
correr `npx eas init` con una cuenta Expo real, el token no se puede obtener
fuera de Expo Go; esto no se pudo probar en este sandbox (sin cuenta Expo ni
red hacia `exp.host`/`api.expo.dev`, igual que ya documentaba este README).

## Notas de seguridad

- El JWT se guarda en `expo-secure-store` (cifrado por el sistema operativo),
  nunca en texto plano.
- La app no incluye ninguna contraseña ni dato bancario: el login es el mismo
  que ya usa el panel `/admin` de `apps/web`.
