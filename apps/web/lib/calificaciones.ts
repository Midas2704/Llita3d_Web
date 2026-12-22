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

export type ResenaProducto = {
  estrellas: number;
  comentario: string | null;
  nombreCliente: string;
  creadoEn: string;
};

export type ResumenProducto = {
  productoSlug: string;
  promedio: number;
  total: number;
  resenas: ResenaProducto[];
};

// Público: reseñas de un producto puntual, para /producto/[slug] y /tienda/[id].
export async function obtenerResenasProducto(slug: string): Promise<ResumenProducto> {
  try {
    return await apiFetch<ResumenProducto>(`/calificaciones/producto/${encodeURIComponent(slug)}`);
  } catch {
    return { productoSlug: slug, promedio: 0, total: 0, resenas: [] };
  }
}

export type ResumenPorProducto = { promedio: number; total: number };

// Público: promedio/total por producto, para la estrella agregada en las
// cards de /catalogo y /tienda.
export async function obtenerResumenCalificacionesPorProducto(): Promise<
  Record<string, ResumenPorProducto>
> {
  try {
    const data = await apiFetch<{ resumenes: Record<string, ResumenPorProducto> }>(
      "/calificaciones/por-producto"
    );
    return data.resumenes;
  } catch {
    return {};
  }
}
