import { leerColeccion, escribirColeccion } from "./store";
import { productos as SEMILLA, type Producto } from "@/data/productos";

// Catálogo editable desde /admin. Se precarga con los productos de ejemplo de
// data/productos.ts y luego vive en archivo local (ver lib/store.ts) hasta que
// exista el backend real de Inventario/Producción (E04) para productos.
const ARCHIVO = "productos.json";

export type { Producto };

export async function listarProductos(): Promise<Producto[]> {
  return leerColeccion(ARCHIVO, SEMILLA);
}

export async function obtenerProducto(slug: string): Promise<Producto | undefined> {
  const productos = await listarProductos();
  return productos.find((p) => p.slug === slug);
}

export async function listarProductosPorCategoria(categoriaSlug: string): Promise<Producto[]> {
  const productos = await listarProductos();
  return productos.filter((p) => p.categoriaSlug === categoriaSlug);
}

function slugificar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function crearProducto(datos: Omit<Producto, "slug"> & { slug?: string }): Promise<Producto> {
  const productos = await listarProductos();
  let slug = datos.slug?.trim() ? slugificar(datos.slug) : slugificar(datos.nombre);
  let intento = slug;
  let i = 2;
  while (productos.some((p) => p.slug === intento)) {
    intento = `${slug}-${i}`;
    i += 1;
  }
  const nuevo: Producto = { ...datos, slug: intento };
  productos.push(nuevo);
  await escribirColeccion(ARCHIVO, productos);
  return nuevo;
}

export async function actualizarProducto(
  slug: string,
  datos: Partial<Omit<Producto, "slug">>,
): Promise<Producto | undefined> {
  const productos = await listarProductos();
  const idx = productos.findIndex((p) => p.slug === slug);
  if (idx === -1) return undefined;
  productos[idx] = { ...productos[idx], ...datos };
  await escribirColeccion(ARCHIVO, productos);
  return productos[idx];
}

export async function eliminarProducto(slug: string): Promise<boolean> {
  const productos = await listarProductos();
  const siguiente = productos.filter((p) => p.slug !== slug);
  if (siguiente.length === productos.length) return false;
  await escribirColeccion(ARCHIVO, siguiente);
  return true;
}
