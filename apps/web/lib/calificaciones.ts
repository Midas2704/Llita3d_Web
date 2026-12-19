import { apiFetch } from "./apiClient";

export type ResumenCalificaciones = {
  total: number;
  promedio: number;
  satisfechos: number;
};

export type CalificacionReciente = {
  estrellas: number;
  comentario: string;
  nombreCliente: string;
  productoNombre: string;
};

// Público (home): contador real de "clientes satisfechos" (calificaciones
// de 4 o 5 estrellas). Ver apps/api .../calificaciones.py.
export async function obtenerResumenCalificaciones(): Promise<ResumenCalificaciones> {
  try {
    return await apiFetch<ResumenCalificaciones>("/calificaciones/resumen");
  } catch {
    return { total: 0, promedio: 0, satisfechos: 0 };
  }
}

// Público (home): reseñas reales con comentario, para la sección
// "Tu opinión nos importa".
export async function obtenerCalificacionesRecientes(limite = 6): Promise<CalificacionReciente[]> {
  try {
    return await apiFetch<CalificacionReciente[]>(`/calificaciones/recientes?limite=${limite}`);
  } catch {
    return [];
  }
}
