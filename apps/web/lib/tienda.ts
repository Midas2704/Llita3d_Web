import { apiFetch, ApiError } from "./apiClient";
import { obtenerTokenCliente, obtenerTokenStaff } from "./session";
import {
  ESTADOS_PRODUCTO_TIENDA,
  ETIQUETAS_ESTADO_TIENDA,
  type EstadoProductoTienda,
  type ProductoTienda,
} from "./estadosTienda";

// Tienda de compra inmediata (/tienda, /admin/tienda, PR #24). GET es público;
// crear/editar/eliminar requiere cualquier staff autenticado, igual que antes
// (ver lib/catalogo.ts, mismo patrón).
export { ESTADOS_PRODUCTO_TIENDA, ETIQUETAS_ESTADO_TIENDA };
export type { EstadoProductoTienda, ProductoTienda };

export async function listarProductosTienda(): Promise<ProductoTienda[]> {
  try {
    return await apiFetch<ProductoTienda[]>("/tienda");
  } catch {
    return [];
  }
}

// Para la web pública (/tienda): oculta los productos que el admin marcó
// como "ocultos" sin borrarlos de la tienda.
export async function listarProductosTiendaPublico(): Promise<ProductoTienda[]> {
  const productos = await listarProductosTienda();
  return productos.filter((p) => p.visible);
}

export async function obtenerProductoTienda(id: string): Promise<ProductoTienda | undefined> {
  try {
    return await apiFetch<ProductoTienda>(`/tienda/${encodeURIComponent(id)}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}

export async function crearProductoTienda(
  datos: Omit<
    ProductoTienda,
    "id" | "creadoEn" | "visible" | "esNuevo" | "esPopular" | "stockBajo"
  > & { visible?: boolean },
): Promise<ProductoTienda | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<ProductoTienda>("/tienda", { method: "POST", token, body: datos });
}

export async function actualizarProductoTienda(
  id: string,
  datos: Partial<Omit<ProductoTienda, "id" | "creadoEn" | "esNuevo" | "esPopular" | "stockBajo">>,
): Promise<ProductoTienda | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  try {
    return await apiFetch<ProductoTienda>(`/tienda/${encodeURIComponent(id)}`, {
      method: "PATCH",
      token,
      body: datos,
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}

export async function eliminarProductoTienda(id: string): Promise<boolean> {
  const token = await obtenerTokenStaff();
  if (!token) return false;
  try {
    await apiFetch<void>(`/tienda/${encodeURIComponent(id)}`, { method: "DELETE", token });
    return true;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return false;
    throw error;
  }
}

// Reserva stock al confirmarse una compra (requiere cliente autenticado: lo
// llama /api/tienda/comprar justo después de crear el pedido con
// comprarDirecto). Si el stock llega a 0, el producto pasa a AGOTADO.
export async function descontarStockTienda(id: string, cantidad: number): Promise<ProductoTienda> {
  const token = await obtenerTokenCliente();
  if (!token) throw new Error("Debes iniciar sesión para comprar.");
  return apiFetch<ProductoTienda>(`/tienda/${encodeURIComponent(id)}/descontar-stock`, {
    method: "PATCH",
    token,
    params: { cantidad: String(cantidad) },
  });
}
