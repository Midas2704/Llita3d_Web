import { apiFetch, apiFetchForm } from "./apiClient";
import { obtenerTokenStaff } from "./session";
import { urlFotoPostRrss, type PostRRSS } from "./postsRrssCliente";

export { urlFotoPostRrss };
export type { PostRRSS };

export async function listarPostsRrss(): Promise<PostRRSS[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  try {
    return await apiFetch<PostRRSS[]>("/marketing/posts-rrss", { token });
  } catch {
    return [];
  }
}

export async function listarPostsRrssPendientesHoy(): Promise<PostRRSS[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  return apiFetch<PostRRSS[]>("/marketing/posts-rrss/pendientes-hoy", { token });
}

export async function crearPostRrss(datos: {
  fechaProgramada: string;
  redSocial: PostRRSS["redSocial"];
  texto: string;
  fotoUrl?: string | null;
  estado?: PostRRSS["estado"];
}): Promise<PostRRSS | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<PostRRSS>("/marketing/posts-rrss", { method: "POST", token, body: datos });
}

export async function actualizarPostRrss(
  id: string,
  datos: Partial<Pick<PostRRSS, "fechaProgramada" | "redSocial" | "texto" | "fotoUrl" | "estado">>,
): Promise<PostRRSS | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<PostRRSS>(`/marketing/posts-rrss/${id}`, { method: "PATCH", token, body: datos });
}

export async function eliminarPostRrss(id: string): Promise<boolean> {
  const token = await obtenerTokenStaff();
  if (!token) return false;
  await apiFetch<void>(`/marketing/posts-rrss/${id}`, { method: "DELETE", token });
  return true;
}

export async function enviarRecordatorioPostRrss(id: string): Promise<boolean> {
  const token = await obtenerTokenStaff();
  if (!token) return false;
  await apiFetch<{ enviado: boolean }>(`/marketing/posts-rrss/${id}/enviar-recordatorio`, {
    method: "POST",
    token,
  });
  return true;
}

export async function subirFotoPostRrss(formData: FormData): Promise<{ fotoUrl: string } | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetchForm<{ fotoUrl: string }>("/marketing/posts-rrss/subir-foto", formData, {
    method: "POST",
    token,
  });
}
