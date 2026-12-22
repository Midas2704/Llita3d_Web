import { apiFetch, ApiError } from "./apiClient";
import { obtenerTokenStaff } from "./session";
import { MATERIALES_FILAMENTO, type ItemInventario, type MaterialFilamento } from "./estadosInventario";

export { MATERIALES_FILAMENTO };
export type { ItemInventario, MaterialFilamento };

// Inventario de filamentos del módulo Taller/Inventario (E04), dominio INV.
// Antes en archivo local, ahora en Postgres (ver apps/api/app/models/produccion.py).
// Solo staff con rol SUPERADMIN/PRODUCCION/INVENTARIO puede leer o escribir.

export async function listarInventario(): Promise<ItemInventario[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  return apiFetch<ItemInventario[]>("/inventario", { token });
}

export type ColorInventario = {
  nombre: string;
  colorHex: string;
  material: MaterialFilamento;
};

// Sin autenticación: el cliente del cotizador público necesita ver qué
// colores hay disponibles en stock antes de pedir uno.
export async function listarColoresDisponibles(material?: MaterialFilamento): Promise<ColorInventario[]> {
  return apiFetch<ColorInventario[]>("/inventario/colores-disponibles", {
    params: material ? { material } : undefined,
  });
}

export async function obtenerItemInventario(id: string): Promise<ItemInventario | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  try {
    return await apiFetch<ItemInventario>(`/inventario/${encodeURIComponent(id)}`, { token });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}

export function stockBajo(item: ItemInventario): boolean {
  return item.cantidadGramos <= item.stockMinimoGramos;
}

export async function crearItemInventario(datos: {
  nombre: string;
  color: string;
  colorHex: string;
  marca: string;
  material: MaterialFilamento;
  cantidadGramos: number;
  stockMinimoGramos: number;
}): Promise<ItemInventario | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<ItemInventario>("/inventario", { method: "POST", token, body: datos });
}

export async function ajustarStockInventario(
  id: string,
  deltaGramos: number,
): Promise<ItemInventario | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  try {
    return await apiFetch<ItemInventario>(`/inventario/${encodeURIComponent(id)}/ajustar-stock`, {
      method: "PATCH",
      token,
      body: { deltaGramos },
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}
