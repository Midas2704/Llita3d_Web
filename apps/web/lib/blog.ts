import { apiFetch } from "./apiClient";
import { obtenerTokenStaff } from "./session";

export type ArticuloBlogResumen = {
  id: string;
  titulo: string;
  slug: string;
  resumen: string;
  imagenDestacada: string;
  publicado: boolean;
  creadoEn: string;
};

export type ArticuloBlog = ArticuloBlogResumen & {
  contenido: string;
  orden: number;
  actualizadoEn: string;
};

export async function listarArticulosPublicos(): Promise<ArticuloBlogResumen[]> {
  try {
    return await apiFetch<ArticuloBlogResumen[]>("/blog/publico");
  } catch {
    return [];
  }
}

export async function obtenerArticuloPublico(slug: string): Promise<ArticuloBlog | undefined> {
  try {
    return await apiFetch<ArticuloBlog>(`/blog/publico/${encodeURIComponent(slug)}`);
  } catch {
    return undefined;
  }
}

export async function listarArticulosAdmin(): Promise<ArticuloBlog[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  return apiFetch<ArticuloBlog[]>("/blog", { token });
}

export async function crearArticulo(datos: {
  titulo: string;
  slug: string;
  resumen: string;
  contenido: string;
  imagenDestacada: string;
  publicado: boolean;
}): Promise<ArticuloBlog> {
  const token = await obtenerTokenStaff();
  if (!token) throw new Error("No autenticado.");
  return apiFetch<ArticuloBlog>("/blog", { method: "POST", token, body: datos });
}

export async function actualizarArticulo(
  id: string,
  datos: { titulo: string; slug: string; resumen: string; contenido: string; imagenDestacada: string; publicado: boolean },
): Promise<ArticuloBlog> {
  const token = await obtenerTokenStaff();
  if (!token) throw new Error("No autenticado.");
  return apiFetch<ArticuloBlog>(`/blog/${id}`, { method: "PUT", token, body: datos });
}

export async function eliminarArticulo(id: string): Promise<void> {
  const token = await obtenerTokenStaff();
  if (!token) throw new Error("No autenticado.");
  await apiFetch<void>(`/blog/${id}`, { method: "DELETE", token });
}
