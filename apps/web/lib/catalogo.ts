import { apiFetch, ApiError } from "./apiClient";
import { obtenerTokenStaff } from "./session";

// Catálogo editable desde /admin (antes archivo local, ver PR #17/#23 para el
// patrón de migración a Postgres). GET es público (/catalogo, /producto/[slug]);
// crear/editar/eliminar requiere cualquier staff autenticado, igual que antes.
export type Producto = {
  slug: string;
  nombre: string;
  categoriaSlug: string;
  descripcion: string;
  especificaciones: string[];
  personalizacion: string[];
  colores: string[];
  precioDesde: number;
  precioOriginal?: number | null;
  descuentoPct?: number | null;
  descuentoVolumen: string;
  plazoEstimado: string;
  pesoBaseGramos?: number | null;
  imagenes: string[];
  destacado: boolean;
  visible: boolean;
  esNuevo: boolean;
  esPopular: boolean;
};

// Opciones del configurador en vivo de la ficha de producto (color/escala/acabado).
export type ColorConfigurador = {
  id: string;
  nombre: string;
  colorHex: string;
  material: string;
};

export type OpcionesConfigurador = {
  colores: ColorConfigurador[];
  escalasPct: number[];
  acabados: string[];
  pesoBaseGramos: number | null;
};

export type PrecioEstimadoConfigurador = {
  precioEstimado: number;
  tiempoEstimadoHoras: number | null;
};

export async function listarProductos(): Promise<Producto[]> {
  try {
    return await apiFetch<Producto[]>("/catalogo");
  } catch {
    return [];
  }
}

// Para la web pública (/catalogo, home, cotizador): oculta los productos que
// el admin marcó como "ocultos" sin borrarlos del catálogo.
export async function listarProductosPublico(): Promise<Producto[]> {
  const productos = await listarProductos();
  return productos.filter((p) => p.visible);
}

export async function obtenerProducto(slug: string): Promise<Producto | undefined> {
  try {
    return await apiFetch<Producto>(`/catalogo/${encodeURIComponent(slug)}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}

export async function obtenerProductoPublico(slug: string): Promise<Producto | undefined> {
  const producto = await obtenerProducto(slug);
  return producto?.visible ? producto : undefined;
}

export async function listarProductosPorCategoria(categoriaSlug: string): Promise<Producto[]> {
  const productos = await listarProductosPublico();
  return productos.filter((p) => p.categoriaSlug === categoriaSlug);
}

export async function crearProducto(
  datos: Omit<Producto, "slug" | "destacado" | "visible" | "esNuevo" | "esPopular"> & {
    slug?: string;
    destacado?: boolean;
    visible?: boolean;
  },
): Promise<Producto | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<Producto>("/catalogo", { method: "POST", token, body: datos });
}

export async function actualizarProducto(
  slug: string,
  datos: Partial<Omit<Producto, "slug" | "esNuevo" | "esPopular">>,
): Promise<Producto | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  try {
    return await apiFetch<Producto>(`/catalogo/${encodeURIComponent(slug)}`, {
      method: "PATCH",
      token,
      body: datos,
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}

export async function eliminarProducto(slug: string): Promise<boolean> {
  const token = await obtenerTokenStaff();
  if (!token) return false;
  try {
    await apiFetch<void>(`/catalogo/${encodeURIComponent(slug)}`, { method: "DELETE", token });
    return true;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return false;
    throw error;
  }
}

export async function obtenerOpcionesConfigurador(slug: string): Promise<OpcionesConfigurador | undefined> {
  try {
    return await apiFetch<OpcionesConfigurador>(`/catalogo/${encodeURIComponent(slug)}/opciones`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}

export async function estimarPrecioConfigurador(
  slug: string,
  datos: { colorFilamentoId: string; escalaPct: number; acabado: string },
): Promise<PrecioEstimadoConfigurador | undefined> {
  try {
    return await apiFetch<PrecioEstimadoConfigurador>(
      `/catalogo/${encodeURIComponent(slug)}/precio-estimado`,
      { method: "POST", body: datos },
    );
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 422)) return undefined;
    throw error;
  }
}
