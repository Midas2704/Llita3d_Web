import { apiFetch } from "./apiClient";
import { obtenerTokenStaff } from "./session";
import type { NotaInterna } from "./estadosCrm";

export type { NotaInterna };

// Notas internas sobre clientes (módulo CRM, E03): visibles solo para staff
// (SUPERADMIN/COMERCIAL/CRM), nunca para el cliente en /mi-cuenta. Antes en
// archivo local, ahora en Postgres (ver apps/api/app/models/crm.py).

export async function listarNotas(): Promise<NotaInterna[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  return apiFetch<NotaInterna[]>("/crm/notas", { token });
}

export async function listarNotasDeCliente(clienteId: string): Promise<NotaInterna[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  return apiFetch<NotaInterna[]>("/crm/notas", { token, params: { cliente_id: clienteId } });
}

export async function crearNota(datos: {
  clienteId: string;
  autor: string;
  texto: string;
}): Promise<NotaInterna> {
  const token = await obtenerTokenStaff();
  if (!token) throw new Error("No autenticado.");
  return apiFetch<NotaInterna>("/crm/notas", { method: "POST", token, body: datos });
}
