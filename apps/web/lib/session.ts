import { cookies } from "next/headers";
import { verificarTokenCliente, verificarTokenStaff } from "./jwt";

// Las cookies guardan directamente el JWT real emitido por el backend FastAPI
// (apps/api/app/core/security.py, JWT + Argon2id) — ya no hay una sesión HMAC
// paralela. Este archivo solo envuelve ese token en cookies httpOnly y lo
// decodifica para las vistas de servidor (layouts/pages).
export type ClienteSession = { tipo: "cliente"; email: string; nombre: string };
export type StaffSession = {
  tipo: "staff";
  email: string;
  nombre: string;
  rol: "SUPERADMIN" | "COMERCIAL" | "ATENCION_CLIENTE" | "CRM" | "PRODUCCION" | "INVENTARIO" | "FINANZAS" | "LOGISTICA" | "MARKETING";
};

const COOKIE_CLIENTE = "llita3d_cliente_session";
const COOKIE_STAFF = "llita3d_staff_session";
const MAX_AGE = 60 * 60 * 24 * 7;

export async function crearSesionCliente(token: string) {
  const store = await cookies();
  store.set(COOKIE_CLIENTE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function crearSesionStaff(token: string) {
  const store = await cookies();
  store.set(COOKIE_STAFF, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function obtenerTokenCliente(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(COOKIE_CLIENTE)?.value;
}

export async function obtenerTokenStaff(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(COOKIE_STAFF)?.value;
}

export async function obtenerSesionCliente(): Promise<ClienteSession | null> {
  const claims = await verificarTokenCliente(await obtenerTokenCliente());
  if (!claims) return null;
  return { tipo: "cliente", email: claims.email, nombre: claims.nombre };
}

export async function obtenerSesionStaff(): Promise<StaffSession | null> {
  const claims = await verificarTokenStaff(await obtenerTokenStaff());
  if (!claims || claims.roles.length === 0) return null;
  return {
    tipo: "staff",
    email: claims.email ?? "",
    nombre: claims.nombre ?? "",
    rol: claims.roles[0] as StaffSession["rol"],
  };
}

export async function cerrarSesionCliente() {
  const store = await cookies();
  store.delete(COOKIE_CLIENTE);
}

export async function cerrarSesionStaff() {
  const store = await cookies();
  store.delete(COOKIE_STAFF);
}

export const NOMBRES_COOKIE = { cliente: COOKIE_CLIENTE, staff: COOKIE_STAFF };
