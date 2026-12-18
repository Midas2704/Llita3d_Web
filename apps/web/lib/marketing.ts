import { apiFetch, ApiError } from "./apiClient";
import { obtenerTokenStaff } from "./session";
import {
  CANALES_CAMPANA,
  ESTADOS_CAMPANA,
  ETIQUETAS_CANAL_CAMPANA,
  ETIQUETAS_ESTADO_CAMPANA,
  type Campana,
  type CanalCampana,
  type EstadoCampana,
} from "./estadosMarketing";

export { CANALES_CAMPANA, ESTADOS_CAMPANA, ETIQUETAS_CANAL_CAMPANA, ETIQUETAS_ESTADO_CAMPANA };
export type { Campana, CanalCampana, EstadoCampana };

// Campañas de marketing (E08), dominio MKT. Antes en archivo local, ahora en
// Postgres (ver apps/api/app/models/marketing.py). Solo staff con rol
// SUPERADMIN/MARKETING puede leer o escribir.

export async function listarCampanas(): Promise<Campana[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  return apiFetch<Campana[]>("/marketing/campanas", { token });
}

export async function obtenerCampana(id: string): Promise<Campana | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  try {
    return await apiFetch<Campana>(`/marketing/campanas/${encodeURIComponent(id)}`, { token });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}

export async function crearCampana(datos: {
  nombre: string;
  canal: CanalCampana;
  fechaInicio: string;
  fechaFin: string | null;
  notas?: string;
}): Promise<Campana | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<Campana>("/marketing/campanas", { method: "POST", token, body: datos });
}

export async function actualizarCampana(
  id: string,
  datos: Partial<{
    estado: EstadoCampana;
    clientesAlcanzados: number;
    conversiones: number;
    notas: string;
  }>,
): Promise<Campana | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  try {
    return await apiFetch<Campana>(`/marketing/campanas/${encodeURIComponent(id)}`, {
      method: "PATCH",
      token,
      body: datos,
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}
