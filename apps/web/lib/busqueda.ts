import { apiFetch } from "./apiClient";

export type ResultadoBusqueda = {
  id: string;
  titulo: string;
  descripcion: string;
  url: string;
};

export type SeccionBusqueda = {
  seccion: string;
  etiqueta: string;
  items: ResultadoBusqueda[];
};

export type BusquedaGlobal = {
  query: string;
  secciones: SeccionBusqueda[];
  total: number;
};

const BUSQUEDA_VACIA: BusquedaGlobal = { query: "", secciones: [], total: 0 };

// Usada solo desde app/api/buscar/route.ts (servidor): el buscador del header
// es un componente de cliente que llama a esa ruta, nunca directo a la API.
export async function buscarGlobal(q: string): Promise<BusquedaGlobal> {
  const termino = q.trim();
  if (!termino) return BUSQUEDA_VACIA;
  try {
    return await apiFetch<BusquedaGlobal>("/buscar", { params: { q: termino } });
  } catch {
    return { ...BUSQUEDA_VACIA, query: termino };
  }
}
