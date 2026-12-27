import { apiFetch, apiFetchForm } from "./apiClient";
import { obtenerTokenStaff } from "./session";
import { urlFotoMiembro, type MiembroEquipo, type PaginaNosotros } from "./nosotrosCliente";

export { urlFotoMiembro };
export type { MiembroEquipo, PaginaNosotros };

export type NosotrosPayload = { pagina: PaginaNosotros; equipo: MiembroEquipo[] };

export async function obtenerNosotrosPublico(): Promise<NosotrosPayload> {
  return apiFetch<NosotrosPayload>("/nosotros/publico");
}

export async function obtenerNosotrosAdmin(): Promise<NosotrosPayload | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  try {
    return await apiFetch<NosotrosPayload>("/nosotros", { token });
  } catch {
    return undefined;
  }
}

export async function actualizarPaginaNosotros(
  datos: Partial<Pick<PaginaNosotros, "intro" | "mision" | "porQueImpresion3d">>,
): Promise<PaginaNosotros | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<PaginaNosotros>("/nosotros", { method: "PUT", token, body: datos });
}

export async function crearMiembroEquipo(formData: FormData): Promise<MiembroEquipo | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetchForm<MiembroEquipo>("/nosotros/miembros", formData, { method: "POST", token });
}

export async function actualizarMiembroEquipo(
  id: string,
  datos: Partial<Pick<MiembroEquipo, "nombre" | "cargo" | "descripcion" | "visible">>,
): Promise<MiembroEquipo | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<MiembroEquipo>(`/nosotros/miembros/${id}`, { method: "PATCH", token, body: datos });
}

export async function reemplazarFotoMiembro(
  id: string,
  formData: FormData,
): Promise<MiembroEquipo | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetchForm<MiembroEquipo>(`/nosotros/miembros/${id}/foto`, formData, {
    method: "PUT",
    token,
  });
}

export async function reordenarEquipo(
  items: { id: string; orden: number }[],
): Promise<MiembroEquipo[] | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<MiembroEquipo[]>("/nosotros/miembros/orden", { method: "PATCH", token, body: { items } });
}

export async function eliminarMiembroEquipo(id: string): Promise<boolean> {
  const token = await obtenerTokenStaff();
  if (!token) return false;
  await apiFetch<void>(`/nosotros/miembros/${id}`, { method: "DELETE", token });
  return true;
}
