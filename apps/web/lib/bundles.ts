import { apiFetch, ApiError } from "./apiClient";
import { obtenerTokenCliente, obtenerTokenStaff } from "./session";
import {
  ESTADOS_BUNDLE,
  ETIQUETAS_ESTADO_BUNDLE,
  type Bundle,
  type BundleItemInput,
  type EstadoBundle,
} from "./estadosBundles";

// Packs/bundles temáticos de la tienda (/tienda, /admin/bundles). GET es
// público; crear/editar/eliminar requiere cualquier staff autenticado,
// mismo patrón que lib/tienda.ts.
export { ESTADOS_BUNDLE, ETIQUETAS_ESTADO_BUNDLE };
export type { Bundle, BundleItemInput, EstadoBundle };

export async function listarBundles(): Promise<Bundle[]> {
  try {
    return await apiFetch<Bundle[]>("/bundles");
  } catch {
    return [];
  }
}

// Para la web pública (/tienda, /bundles): oculta los packs que el admin
// marcó como "ocultos" sin borrarlos.
export async function listarBundlesPublico(): Promise<Bundle[]> {
  const bundles = await listarBundles();
  return bundles.filter((b) => b.visible);
}

export async function obtenerBundle(id: string): Promise<Bundle | undefined> {
  try {
    return await apiFetch<Bundle>(`/bundles/${encodeURIComponent(id)}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}

export async function crearBundle(datos: {
  nombre: string;
  descripcion?: string;
  imagen?: string | null;
  precio: number;
  estado?: EstadoBundle;
  stock: number;
  visible?: boolean;
  items: BundleItemInput[];
}): Promise<Bundle | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<Bundle>("/bundles", { method: "POST", token, body: datos });
}

export async function actualizarBundle(
  id: string,
  datos: Partial<{
    nombre: string;
    descripcion: string;
    imagen: string | null;
    precio: number;
    estado: EstadoBundle;
    stock: number;
    visible: boolean;
    items: BundleItemInput[];
  }>,
): Promise<Bundle | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  try {
    return await apiFetch<Bundle>(`/bundles/${encodeURIComponent(id)}`, {
      method: "PATCH",
      token,
      body: datos,
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}

export async function eliminarBundle(id: string): Promise<boolean> {
  const token = await obtenerTokenStaff();
  if (!token) return false;
  try {
    await apiFetch<void>(`/bundles/${encodeURIComponent(id)}`, { method: "DELETE", token });
    return true;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return false;
    throw error;
  }
}

// Reserva stock al confirmarse una compra (requiere cliente autenticado:
// lo llama /api/bundles/comprar justo después de crear el pedido con
// comprarDirecto). Si el stock llega a 0, el pack pasa a AGOTADO.
export async function descontarStockBundle(id: string, cantidad: number): Promise<Bundle> {
  const token = await obtenerTokenCliente();
  if (!token) throw new Error("Debes iniciar sesión para comprar.");
  return apiFetch<Bundle>(`/bundles/${encodeURIComponent(id)}/descontar-stock`, {
    method: "PATCH",
    token,
    params: { cantidad: String(cantidad) },
  });
}
