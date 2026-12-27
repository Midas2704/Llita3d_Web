import { apiFetch } from "./apiClient";
import { obtenerTokenCliente, obtenerTokenStaff } from "./session";
import {
  ETIQUETAS_CONDICION,
  ETIQUETAS_ESTADO_COMPLETADA,
  ETIQUETAS_RECOMPENSA,
  ETIQUETAS_TIPO_MISION,
  etiquetaRecompensa,
  type CondicionMision,
  type EstadoMisionCompletada,
  type Mision,
  type MisionCompletada,
  type MisionDisponible,
  type RecompensaMision,
  type TipoMision,
} from "./estadosMisiones";

export {
  ETIQUETAS_CONDICION,
  ETIQUETAS_ESTADO_COMPLETADA,
  ETIQUETAS_RECOMPENSA,
  ETIQUETAS_TIPO_MISION,
  etiquetaRecompensa,
};
export type {
  CondicionMision,
  EstadoMisionCompletada,
  Mision,
  MisionCompletada,
  MisionDisponible,
  RecompensaMision,
  TipoMision,
};

// Sistema de misiones y recompensas (ver apps/api/app/models/misiones.py):
// misiones ACTIVIDAD se completan solas al cumplirse la condición (acreditado
// desde el backend al confirmarse un pago); misiones RRSS las reclama el
// cliente subiendo evidencia y Jefa las aprueba/rechaza desde /admin/misiones.

export type DatosMision = {
  nombre: string;
  descripcion: string;
  tipo: TipoMision;
  activo: boolean;
  condicionTipo: CondicionMision | null;
  condicionValor: number | null;
  periodoDias: number | null;
  descripcionAccion: string | null;
  requiereUrl: boolean;
  recompensaTipo: RecompensaMision;
  recompensaValor: number | null;
  recompensaTexto: string | null;
  usosPorCliente: number;
};

export type MisionDestacada = {
  id: string;
  nombre: string;
  descripcion: string;
  tipo: TipoMision;
  recompensaResumen: string;
};

// Público (home): hasta 3 misiones activas, sin datos de cliente.
export async function listarMisionesDestacadas(): Promise<MisionDestacada[]> {
  try {
    return await apiFetch<MisionDestacada[]>("/misiones/destacadas");
  } catch {
    return [];
  }
}

export async function listarMisionesAdmin(): Promise<Mision[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  return apiFetch<Mision[]>("/admin/misiones", { token });
}

export async function crearMision(datos: DatosMision): Promise<Mision | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<Mision>("/admin/misiones", { method: "POST", token, body: datos });
}

export async function actualizarMision(id: string, datos: DatosMision): Promise<Mision | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<Mision>(`/admin/misiones/${encodeURIComponent(id)}`, {
    method: "PUT",
    token,
    body: datos,
  });
}

export async function eliminarMision(id: string): Promise<void> {
  const token = await obtenerTokenStaff();
  if (!token) return;
  await apiFetch<void>(`/admin/misiones/${encodeURIComponent(id)}`, { method: "DELETE", token });
}

export async function listarMisionesPendientes(): Promise<MisionCompletada[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  try {
    return await apiFetch<MisionCompletada[]>("/admin/misiones/pendientes", { token });
  } catch {
    return [];
  }
}

export async function revisarMisionCompletada(
  id: string,
  aprobar: boolean,
  notaStaff?: string,
): Promise<MisionCompletada | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<MisionCompletada>(`/admin/misiones/completadas/${encodeURIComponent(id)}`, {
    method: "PATCH",
    token,
    body: { aprobar, notaStaff },
  });
}

export async function listarMisionesCliente(): Promise<MisionDisponible[]> {
  const token = await obtenerTokenCliente();
  if (!token) return [];
  try {
    return await apiFetch<MisionDisponible[]>("/clientes/misiones", { token });
  } catch {
    return [];
  }
}

export async function reclamarMision(
  misionId: string,
  urlEvidencia: string | undefined,
  notaCliente: string | undefined,
): Promise<MisionCompletada | undefined> {
  const token = await obtenerTokenCliente();
  if (!token) return undefined;
  return apiFetch<MisionCompletada>(`/clientes/misiones/${encodeURIComponent(misionId)}/reclamar`, {
    method: "POST",
    token,
    body: { urlEvidencia, notaCliente },
  });
}

export async function canjearRecompensa(
  completadaId: string,
): Promise<{ completada: MisionCompletada; mensaje: string } | undefined> {
  const token = await obtenerTokenCliente();
  if (!token) return undefined;
  return apiFetch<{ completada: MisionCompletada; mensaje: string }>(
    `/clientes/misiones/completadas/${encodeURIComponent(completadaId)}/canjear`,
    { method: "POST", token },
  );
}
