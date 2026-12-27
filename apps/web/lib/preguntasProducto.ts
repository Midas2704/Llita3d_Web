import { apiFetch, ApiError } from "./apiClient";
import { obtenerTokenCliente, obtenerTokenStaff } from "./session";

// Q&A de productos (/producto/[slug]): cualquiera pregunta sin login, el
// equipo responde desde /admin/preguntas y la respuesta queda visible para
// todos (como el Q&A de Amazon). Dominio COM, ver apps/api .../catalogo.py.
export type PreguntaProducto = {
  id: string;
  productoSlug: string;
  nombrePreguntador: string;
  pregunta: string;
  respuesta: string | null;
  creadoEn: string;
  respondidoEn: string | null;
  visible: boolean;
};

export type PreguntaProductoAdmin = PreguntaProducto & {
  productoNombre: string;
  respondidoPorNombre: string | null;
};

export async function listarPreguntasProducto(slug: string): Promise<PreguntaProducto[]> {
  try {
    return await apiFetch<PreguntaProducto[]>(`/catalogo/${encodeURIComponent(slug)}/preguntas`);
  } catch {
    return [];
  }
}

export async function crearPreguntaProducto(
  slug: string,
  datos: { nombrePreguntador?: string; pregunta: string },
): Promise<PreguntaProducto> {
  const token = await obtenerTokenCliente();
  return apiFetch<PreguntaProducto>(`/catalogo/${encodeURIComponent(slug)}/preguntas`, {
    method: "POST",
    token,
    body: datos,
  });
}

export async function listarPreguntasAdmin(pendiente?: boolean): Promise<PreguntaProductoAdmin[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  try {
    return await apiFetch<PreguntaProductoAdmin[]>("/admin/preguntas", {
      token,
      params: { pendiente: pendiente === undefined ? undefined : String(pendiente) },
    });
  } catch {
    return [];
  }
}

export async function contarPreguntasPendientes(): Promise<number> {
  const token = await obtenerTokenStaff();
  if (!token) return 0;
  try {
    const data = await apiFetch<{ pendientes: number }>("/admin/preguntas/pendientes-count", { token });
    return data.pendientes;
  } catch {
    return 0;
  }
}

export async function actualizarPreguntaAdmin(
  id: string,
  datos: { respuesta?: string; visible?: boolean },
): Promise<PreguntaProductoAdmin | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<PreguntaProductoAdmin>(`/admin/preguntas/${id}`, { method: "PATCH", token, body: datos });
}

export { ApiError };
