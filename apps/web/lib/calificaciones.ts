import { apiFetch } from "./apiClient";

export type ResumenCalificaciones = {
  total: number;
  promedio: number;
  satisfechos: number;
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
