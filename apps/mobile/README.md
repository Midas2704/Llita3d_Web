# Llita3D Pedidos (app móvil)

App Android nativa, simplificada, solo para gestionar pedidos: login con la
misma cuenta de staff del panel web, lista de pedidos con filtro por estado,
detalle de un pedido con cambio de estado, y creación manual de un pedido
(para encargos que llegan por WhatsApp o en persona).

Construida con [Expo](https://expo.dev) (React Native + TypeScript) y
[Expo Router](https://docs.expo.dev/router/introduction/). Habla directo con
la misma API FastAPI que usa `apps/web` (`apps/api`), vía JWT.

## Qué incluye

- **Login** (`app/login.tsx`): `POST /api/v1/auth/login`, guarda el JWT con
  `expo-secure-store` (Keystore de Android, no AsyncStorage plano).
- **Lista de pedidos** (`app/(app)/pedidos/index.tsx`): `GET /api/v1/pedidos`,
  filtro por estado, pull-to-refresh. Solo visible para roles
  SUPERADMIN / COMERCIAL / ATENCION_CLIENTE / FINANZAS (los mismos que exige
  el backend); otro rol ve un aviso en vez de forzar un 403.
- **Detalle + cambio de estado** (`app/(app)/pedidos/[id].tsx`):
  `GET /api/v1/pedidos/{id}` + `PATCH /api/v1/pedidos/{id}/estado`. Pide el
  total al pasar a COTIZADO si el pedido todavía no tiene uno.
- **Crear pedido manual** (`app/(app)/pedidos/nuevo.tsx`):
  `GET /api/v1/clientes` + `POST /api/v1/pedidos`. El backend solo acepta un
  pedido para un cliente **ya registrado** (no hay endpoint para que el staff
  cree clientes nuevos todavía); si el cliente no existe, la app lo indica y
  hay que pedirle que se registre en llita3d.cl primero.

## No incluido todavía

- **Notificaciones push**: no implementado. El backend no tiene (todavía) un
  endpoint para registrar tokens de push ni dispara eventos al crear/cambiar
  un pedido; agregarlo requiere una tabla de tokens + `expo-server-sdk` en
  `apps/api` para enviar el push desde el servidor en los mismos puntos donde
  ya se envían emails (`enviar_cotizacion_lista`, `enviar_pedido_listo`,
  etc. en `apps/api/app/api/v1/pedidos.py`). Quedó fuera de este PR por ser
  la parte más compleja (requisito marcado como opcional).
- Crear clientes nuevos desde la app (ver limitación arriba).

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

## Notas de seguridad

- El JWT se guarda en `expo-secure-store` (cifrado por el sistema operativo),
  nunca en texto plano.
- La app no incluye ninguna contraseña ni dato bancario: el login es el mismo
  que ya usa el panel `/admin` de `apps/web`.
