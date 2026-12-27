import { apiFetch, apiFetchForm } from "./apiClient";
import { obtenerTokenCliente, obtenerTokenStaff } from "./session";
import { urlImagenUgc, type FotoCliente } from "./ugcCliente";

export { urlImagenUgc };
export type { FotoCliente };

export async function listarMisFotos(): Promise<FotoCliente[]> {
  const token = await obtenerTokenCliente();
  if (!token) return [];
  try {
    return await apiFetch<FotoCliente[]>("/clientes/mis-fotos", { token });
  } catch {
    return [];
  }
}

export async function subirMiFoto(formData: FormData): Promise<FotoCliente | undefined> {
  const token = await obtenerTokenCliente();
  if (!token) return undefined;
  return apiFetchForm<FotoCliente>("/clientes/mis-fotos", formData, { method: "POST", token });
}

export async function eliminarMiFoto(id: string): Promise<boolean> {
  const token = await obtenerTokenCliente();
  if (!token) return false;
  await apiFetch<void>(`/clientes/mis-fotos/${id}`, { method: "DELETE", token });
  return true;
}

export async function listarFotosGaleria(): Promise<FotoCliente[]> {
  try {
    return await apiFetch<FotoCliente[]>("/ugc/fotos");
  } catch {
    return [];
  }
}

export async function listarFotosAdmin(): Promise<FotoCliente[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  try {
    return await apiFetch<FotoCliente[]>("/admin/ugc", { token });
  } catch {
    return [];
  }
}

export async function actualizarFotoAdmin(
  id: string,
  datos: Partial<Pick<FotoCliente, "visible" | "descripcion">>,
): Promise<FotoCliente | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<FotoCliente>(`/admin/ugc/${id}`, { method: "PATCH", token, body: datos });
}
