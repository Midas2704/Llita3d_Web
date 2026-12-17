import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

// Sesión firmada simple (HMAC) mientras no exista el login real contra el backend
// FastAPI (JWT + Argon2id, ver apps/api). Sirve para proteger /mi-cuenta y /admin
// en esta demo de portal cliente / panel admin. Supuesto a reemplazar por el auth
// definitivo del backend.
const SECRET = process.env.SESSION_SECRET ?? "llita3d-dev-secret-cambiar-en-produccion";

export type ClienteSession = { tipo: "cliente"; email: string; nombre: string };
export type StaffSession = {
  tipo: "staff";
  email: string;
  nombre: string;
  rol: "SUPERADMIN" | "COMERCIAL" | "CRM" | "PRODUCCION" | "INVENTARIO" | "FINANZAS" | "LOGISTICA" | "MARKETING";
};
export type SessionPayload = ClienteSession | StaffSession;

const COOKIE_CLIENTE = "llita3d_cliente_session";
const COOKIE_STAFF = "llita3d_staff_session";

function firmar(valor: string) {
  return createHmac("sha256", SECRET).update(valor).digest("hex");
}

function empaquetar(payload: SessionPayload) {
  const json = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const firma = firmar(json);
  return `${json}.${firma}`;
}

function desempaquetar<T extends SessionPayload>(token: string | undefined): T | null {
  if (!token) return null;
  const [json, firma] = token.split(".");
  if (!json || !firma) return null;
  const esperada = firmar(json);
  const a = Buffer.from(firma);
  const b = Buffer.from(esperada);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(json, "base64url").toString("utf-8")) as T;
  } catch {
    return null;
  }
}

export async function crearSesionCliente(payload: ClienteSession) {
  const store = await cookies();
  store.set(COOKIE_CLIENTE, empaquetar(payload), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function crearSesionStaff(payload: StaffSession) {
  const store = await cookies();
  store.set(COOKIE_STAFF, empaquetar(payload), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function obtenerSesionCliente(): Promise<ClienteSession | null> {
  const store = await cookies();
  return desempaquetar<ClienteSession>(store.get(COOKIE_CLIENTE)?.value);
}

export async function obtenerSesionStaff(): Promise<StaffSession | null> {
  const store = await cookies();
  return desempaquetar<StaffSession>(store.get(COOKIE_STAFF)?.value);
}

export async function cerrarSesionCliente() {
  const store = await cookies();
  store.delete(COOKIE_CLIENTE);
}

export async function cerrarSesionStaff() {
  const store = await cookies();
  store.delete(COOKIE_STAFF);
}

export function leerTokenDesdeCookieHeader(
  cookieHeader: string | null,
  nombre: string,
): string | undefined {
  if (!cookieHeader) return undefined;
  const partes = cookieHeader.split(";").map((p) => p.trim());
  for (const parte of partes) {
    if (parte.startsWith(`${nombre}=`)) {
      return decodeURIComponent(parte.slice(nombre.length + 1));
    }
  }
  return undefined;
}

export function verificarToken<T extends SessionPayload>(token: string | undefined): T | null {
  return desempaquetar<T>(token);
}

export const NOMBRES_COOKIE = { cliente: COOKIE_CLIENTE, staff: COOKIE_STAFF };
