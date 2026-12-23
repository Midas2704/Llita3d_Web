import { apiRequest } from "./client";
import type { Usuario } from "../types";

interface TokenResponse {
  access_token: string;
  token_type: string;
}

interface MeResponse {
  id: string;
  email: string;
  full_name: string;
  roles: string[];
}

export async function login(email: string, password: string): Promise<string> {
  const data = await apiRequest<TokenResponse>("/auth/login", {
    method: "POST",
    body: { email, password },
    auth: false,
  });
  return data.access_token;
}

export async function obtenerPerfil(): Promise<Usuario> {
  const data = await apiRequest<MeResponse>("/auth/me");
  return { id: data.id, email: data.email, fullName: data.full_name, roles: data.roles };
}

export async function logout(): Promise<void> {
  await apiRequest<void>("/auth/logout", { method: "POST" });
}

// Roles que la app considera "gestión de pedidos" (los mismos que exige el
// backend en apps/api/app/api/v1/pedidos.py: ROLES_GESTION_PEDIDOS). Un
// usuario con otro rol (p.ej. PRODUCCION) puede iniciar sesión pero verá un
// aviso en vez de la lista de pedidos.
export const ROLES_GESTION_PEDIDOS = ["SUPERADMIN", "COMERCIAL", "ATENCION_CLIENTE", "FINANZAS"];

export function puedeGestionarPedidos(roles: string[]): boolean {
  return roles.some((rol) => ROLES_GESTION_PEDIDOS.includes(rol));
}

// Mismos roles que exige el backend en apps/api/app/api/v1/taller.py
// (ROLES_TALLER/ROLES_INVENTARIO).
export const ROLES_TALLER = ["SUPERADMIN", "PRODUCCION"];
export const ROLES_INVENTARIO = ["SUPERADMIN", "PRODUCCION", "INVENTARIO"];

export function puedeVerTaller(roles: string[]): boolean {
  return roles.some((rol) => ROLES_TALLER.includes(rol));
}

export function puedeVerInventario(roles: string[]): boolean {
  return roles.some((rol) => ROLES_INVENTARIO.includes(rol));
}
