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
  type MensajeBanner,
} from "./estadosMarketing";

export { CANALES_CAMPANA, ESTADOS_CAMPANA, ETIQUETAS_CANAL_CAMPANA, ETIQUETAS_ESTADO_CAMPANA };
export type { Campana, CanalCampana, EstadoCampana, MensajeBanner };

// Banner promocional (cinta animada en todo el sitio), dominio MKT. Jefa crea
// y activa/desactiva mensajes desde /admin/banner sin tocar código: puede
// dejar listas campañas futuras (p. ej. Navidad) inactivas y activarlas
// cuando quiera. El público solo ve los mensajes con activo=true.

export async function listarMensajesBannerPublico(): Promise<MensajeBanner[]> {
  return apiFetch<MensajeBanner[]>("/marketing/banner/publico");
}

export async function listarMensajesBannerAdmin(): Promise<MensajeBanner[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  try {
    return await apiFetch<MensajeBanner[]>("/marketing/banner", { token });
  } catch {
    return [];
  }
}

export async function crearMensajeBanner(datos: {
  texto: string;
  icono?: string;
}): Promise<MensajeBanner | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<MensajeBanner>("/marketing/banner", { method: "POST", token, body: datos });
}

export async function actualizarMensajeBanner(
  id: string,
  datos: Partial<{ texto: string; icono: string; activo: boolean }>,
): Promise<MensajeBanner | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  try {
    return await apiFetch<MensajeBanner>(`/marketing/banner/${encodeURIComponent(id)}`, {
      method: "PATCH",
      token,
      body: datos,
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}

export async function reordenarMensajesBanner(
  items: { id: string; orden: number }[],
): Promise<MensajeBanner[] | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<MensajeBanner[]>("/marketing/banner/orden", { method: "PATCH", token, body: { items } });
}

export async function eliminarMensajeBanner(id: string): Promise<boolean> {
  const token = await obtenerTokenStaff();
  if (!token) return false;
  await apiFetch<void>(`/marketing/banner/${encodeURIComponent(id)}`, { method: "DELETE", token });
  return true;
}

// Campañas de marketing (E08), dominio MKT. Antes en archivo local, ahora en
// Postgres (ver apps/api/app/models/marketing.py). Solo staff con rol
// SUPERADMIN/MARKETING puede leer o escribir.

export async function listarCampanas(): Promise<Campana[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  try {
    return await apiFetch<Campana[]>("/marketing/campanas", { token });
  } catch {
    return [];
  }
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
