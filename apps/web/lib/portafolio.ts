import { apiFetch, apiFetchForm } from "./apiClient";
import { obtenerTokenStaff } from "./session";
import { urlImagenPortafolio, type TrabajoPortafolio } from "./portafolioCliente";

export { urlImagenPortafolio };
export type { TrabajoPortafolio };

export async function listarPortafolioAdmin(): Promise<TrabajoPortafolio[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  return apiFetch<TrabajoPortafolio[]>("/portafolio", { token });
}

export async function listarPortafolioPublico(categoria?: string): Promise<TrabajoPortafolio[]> {
  return apiFetch<TrabajoPortafolio[]>("/portafolio/publico", {
    params: { categoria },
  });
}

export async function obtenerTrabajoPublico(id: string): Promise<TrabajoPortafolio | undefined> {
  const trabajos = await listarPortafolioPublico();
  return trabajos.find((t) => t.id === id);
}

export async function crearTrabajoPortafolio(formData: FormData): Promise<TrabajoPortafolio | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetchForm<TrabajoPortafolio>("/portafolio", formData, { method: "POST", token });
}

export async function actualizarTrabajoPortafolio(
  id: string,
  datos: Partial<Pick<TrabajoPortafolio, "titulo" | "descripcion" | "categoria" | "visible">>,
): Promise<TrabajoPortafolio | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<TrabajoPortafolio>(`/portafolio/${id}`, { method: "PATCH", token, body: datos });
}

export async function reemplazarImagenTrabajo(
  id: string,
  formData: FormData,
): Promise<TrabajoPortafolio | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetchForm<TrabajoPortafolio>(`/portafolio/${id}/imagen`, formData, { method: "PUT", token });
}

export async function subirFotoReferenciaTrabajo(
  id: string,
  formData: FormData,
): Promise<TrabajoPortafolio | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetchForm<TrabajoPortafolio>(`/portafolio/${id}/foto-referencia`, formData, {
    method: "PUT",
    token,
  });
}

export async function eliminarFotoReferenciaTrabajo(id: string): Promise<TrabajoPortafolio | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<TrabajoPortafolio>(`/portafolio/${id}/foto-referencia`, { method: "DELETE", token });
}

export async function reordenarPortafolio(
  items: { id: string; orden: number }[],
): Promise<TrabajoPortafolio[] | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<TrabajoPortafolio[]>("/portafolio/orden", { method: "PATCH", token, body: { items } });
}

export async function eliminarTrabajoPortafolio(id: string): Promise<boolean> {
  const token = await obtenerTokenStaff();
  if (!token) return false;
  await apiFetch<void>(`/portafolio/${id}`, { method: "DELETE", token });
  return true;
}
