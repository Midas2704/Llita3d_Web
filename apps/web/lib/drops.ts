import { apiFetch, ApiError } from "./apiClient";
import { obtenerTokenCliente, obtenerTokenStaff } from "./session";
import type { Drop } from "./estadosDrops";
import type { Pedido } from "./estados";

export type { Drop };

// Drop semanal de edición limitada (pedido de Jefa, 23 dic 2026): figura en
// tiraje limitado con fecha de lanzamiento y stock contado. Implementado
// completo pero desactivado por defecto: Jefa lo configura y activa desde
// /admin/drops cuando tenga público.

export async function obtenerDropActivo(): Promise<Drop | undefined> {
  try {
    return await apiFetch<Drop>("/drops/activo");
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}

export async function listarDropsAdmin(): Promise<Drop[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  try {
    return await apiFetch<Drop[]>("/admin/drops", { token });
  } catch {
    return [];
  }
}

export async function crearDrop(datos: {
  titulo: string;
  descripcion?: string;
  fotoUrl?: string | null;
  precio: number;
  unidadesDisponibles: number;
  fechaLanzamiento: string;
  activo?: boolean;
  productoTiendaId?: string | null;
}): Promise<Drop | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<Drop>("/admin/drops", { method: "POST", token, body: datos });
}

export async function actualizarDrop(
  id: string,
  datos: Partial<{
    titulo: string;
    descripcion: string;
    fotoUrl: string | null;
    precio: number;
    unidadesDisponibles: number;
    fechaLanzamiento: string;
    activo: boolean;
    productoTiendaId: string | null;
  }>,
): Promise<Drop | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  try {
    return await apiFetch<Drop>(`/admin/drops/${encodeURIComponent(id)}`, {
      method: "PUT",
      token,
      body: datos,
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}

export async function eliminarDrop(id: string): Promise<boolean> {
  const token = await obtenerTokenStaff();
  if (!token) return false;
  try {
    await apiFetch<void>(`/admin/drops/${encodeURIComponent(id)}`, { method: "DELETE", token });
    return true;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return false;
    throw error;
  }
}

// Compra inmediata del drop activo (cliente autenticado): el backend reserva
// stock con SELECT ... FOR UPDATE y crea el pedido en un solo paso atómico
// (ver POST /drops/activo/comprar en apps/api), a diferencia de /tienda que
// hace esos dos pasos por separado.
export async function comprarDropActivo(cantidad: number): Promise<Pedido> {
  const token = await obtenerTokenCliente();
  if (!token) throw new Error("Debes iniciar sesión para comprar.");
  return apiFetch<Pedido>("/drops/activo/comprar", { method: "POST", token, body: { cantidad } });
}
