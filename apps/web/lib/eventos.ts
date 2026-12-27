import { apiFetch, apiFetchForm } from "./apiClient";
import { obtenerTokenStaff } from "./session";
import {
  urlEmbedVideo,
  urlImagenEvento,
  type Evento,
  type FotoGaleria,
  type TipoEvento,
} from "./eventosCliente";

export { urlEmbedVideo, urlImagenEvento };
export type { Evento, FotoGaleria, TipoEvento };

export async function listarEventosPublicos(): Promise<Evento[]> {
  try {
    return await apiFetch<Evento[]>("/eventos/publicos");
  } catch {
    return [];
  }
}

export async function obtenerEventoPublico(id: string): Promise<Evento | undefined> {
  try {
    return await apiFetch<Evento>(`/eventos/publicos/${id}`);
  } catch {
    return undefined;
  }
}

export async function listarEventosAdmin(): Promise<Evento[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  try {
    return await apiFetch<Evento[]>("/eventos/admin", { token });
  } catch {
    return [];
  }
}

export async function crearEvento(datos: {
  titulo: string;
  descripcion: string;
  tipo: TipoEvento;
  fechaInicio: string;
  fechaFin?: string | null;
  lugar: string;
  videoUrl?: string | null;
  destacado: boolean;
  visible: boolean;
}): Promise<Evento | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<Evento>("/eventos/admin", { method: "POST", token, body: datos });
}

export async function actualizarEvento(
  id: string,
  datos: Partial<{
    titulo: string;
    descripcion: string;
    tipo: TipoEvento;
    fechaInicio: string;
    fechaFin: string | null;
    lugar: string;
    videoUrl: string | null;
    destacado: boolean;
    visible: boolean;
  }>,
): Promise<Evento | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<Evento>(`/eventos/admin/${id}`, { method: "PUT", token, body: datos });
}

export async function eliminarEvento(id: string): Promise<boolean> {
  const token = await obtenerTokenStaff();
  if (!token) return false;
  await apiFetch<void>(`/eventos/admin/${id}`, { method: "DELETE", token });
  return true;
}

export async function reordenarEventos(
  items: { id: string; orden: number }[],
): Promise<Evento[] | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<Evento[]>("/eventos/admin/orden", { method: "PATCH", token, body: { items } });
}

export async function subirFotoPortadaEvento(
  id: string,
  formData: FormData,
): Promise<Evento | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetchForm<Evento>(`/eventos/admin/${id}/foto-portada`, formData, {
    method: "POST",
    token,
  });
}

export async function agregarFotoGaleriaEvento(
  id: string,
  formData: FormData,
): Promise<Evento | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetchForm<Evento>(`/eventos/admin/${id}/galeria`, formData, { method: "POST", token });
}

export async function eliminarFotoGaleriaEvento(
  id: string,
  fotoIndex: number,
): Promise<Evento | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<Evento>(`/eventos/admin/${id}/galeria/${fotoIndex}`, {
    method: "DELETE",
    token,
  });
}
