import { apiFetch, ApiError } from "./apiClient";
import { obtenerTokenStaff } from "./session";

// Preguntas frecuentes del home, dominio MKT (ver
// apps/api/app/models/configuracion_global.py::PreguntaFrecuente). Antes
// hardcodeadas en components/Faq.tsx; ahora editables desde
// /admin/configuracion/faq sin tocar código.

export type PreguntaFrecuente = {
  id: string;
  pregunta: string;
  respuesta: string;
  activa: boolean;
  orden: number;
};

export async function listarFaqPublico(): Promise<PreguntaFrecuente[]> {
  try {
    return await apiFetch<PreguntaFrecuente[]>("/configuracion/faq/publico");
  } catch {
    return [];
  }
}

export async function listarFaqAdmin(): Promise<PreguntaFrecuente[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  try {
    return await apiFetch<PreguntaFrecuente[]>("/configuracion/faq", { token });
  } catch {
    return [];
  }
}

export async function crearPreguntaFaq(datos: {
  pregunta: string;
  respuesta: string;
}): Promise<PreguntaFrecuente | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<PreguntaFrecuente>("/configuracion/faq", { method: "POST", token, body: datos });
}

export async function actualizarPreguntaFaq(
  id: string,
  datos: Partial<{ pregunta: string; respuesta: string; activa: boolean }>,
): Promise<PreguntaFrecuente | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  try {
    return await apiFetch<PreguntaFrecuente>(`/configuracion/faq/${encodeURIComponent(id)}`, {
      method: "PATCH",
      token,
      body: datos,
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}

export async function reordenarPreguntasFaq(
  items: { id: string; orden: number }[],
): Promise<PreguntaFrecuente[] | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<PreguntaFrecuente[]>("/configuracion/faq/orden", { method: "PATCH", token, body: { items } });
}

export async function eliminarPreguntaFaq(id: string): Promise<boolean> {
  const token = await obtenerTokenStaff();
  if (!token) return false;
  await apiFetch<void>(`/configuracion/faq/${encodeURIComponent(id)}`, { method: "DELETE", token });
  return true;
}
