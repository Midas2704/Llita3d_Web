import { apiFetch, ApiError } from "./apiClient";
import { obtenerTokenStaff } from "./session";
import {
  ETAPAS_OPORTUNIDAD,
  ETIQUETAS_ETAPA,
  ETIQUETAS_ORIGEN,
  type EtapaOportunidad,
  type EventoEtapa,
  type Oportunidad,
} from "./estadosCrm";

export { ETAPAS_OPORTUNIDAD, ETIQUETAS_ETAPA, ETIQUETAS_ORIGEN };
export type { EtapaOportunidad, EventoEtapa, Oportunidad };

// Pipeline de oportunidades/cotizaciones del módulo CRM (E03), dominio CRM.
// Antes en archivo local, ahora en Postgres (ver apps/api/app/models/crm.py).
// Solo staff con rol SUPERADMIN/COMERCIAL/CRM puede leer o escribir.

export async function listarOportunidades(): Promise<Oportunidad[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  try {
    return await apiFetch<Oportunidad[]>("/crm/oportunidades", { token });
  } catch {
    return [];
  }
}

export async function obtenerOportunidad(id: string): Promise<Oportunidad | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  try {
    return await apiFetch<Oportunidad>(`/crm/oportunidades/${encodeURIComponent(id)}`, { token });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}

export async function listarOportunidadesDeCliente(email: string): Promise<Oportunidad[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  return apiFetch<Oportunidad[]>("/crm/oportunidades", { token, params: { cliente_email: email } });
}

export async function crearOportunidad(datos: {
  titulo: string;
  clienteNombre: string;
  clienteEmail: string;
  clienteTelefono: string;
  valorEstimado?: number | null;
}): Promise<Oportunidad | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<Oportunidad>("/crm/oportunidades", { method: "POST", token, body: datos });
}

export async function moverEtapaOportunidad(
  id: string,
  etapa: EtapaOportunidad,
  nota?: string,
  valorEstimado?: number | null,
): Promise<Oportunidad | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  try {
    return await apiFetch<Oportunidad>(`/crm/oportunidades/${encodeURIComponent(id)}`, {
      method: "PATCH",
      token,
      body: { etapa, nota, valorEstimado },
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}
