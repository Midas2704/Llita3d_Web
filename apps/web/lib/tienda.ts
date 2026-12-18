import { leerColeccion, escribirColeccion } from "./store";
import {
  ESTADOS_PRODUCTO_TIENDA,
  ETIQUETAS_ESTADO_TIENDA,
  type EstadoProductoTienda,
  type ProductoTienda,
} from "./estadosTienda";

// Tienda de compra inmediata: trabajos ya hechos que Jefa publica desde
// /admin/tienda con precio/stock/disponibilidad fijos (a diferencia del
// catálogo, que es a pedido/cotización). Mismo patrón que lib/catalogo.ts:
// archivo local hasta que exista el backend real de Producción/Inventario
// para productos (ver lib/store.ts).
const ARCHIVO = "tienda.json";
const SEMILLA: ProductoTienda[] = [];

export { ESTADOS_PRODUCTO_TIENDA, ETIQUETAS_ESTADO_TIENDA };
export type { EstadoProductoTienda, ProductoTienda };

export async function listarProductosTienda(): Promise<ProductoTienda[]> {
  return leerColeccion(ARCHIVO, SEMILLA);
}

export async function obtenerProductoTienda(id: string): Promise<ProductoTienda | undefined> {
  const productos = await listarProductosTienda();
  return productos.find((p) => p.id === id);
}

export async function crearProductoTienda(
  datos: Omit<ProductoTienda, "id" | "creadoEn">,
): Promise<ProductoTienda> {
  const productos = await listarProductosTienda();
  const nuevo: ProductoTienda = {
    ...datos,
    id: `tienda-${Date.now()}`,
    creadoEn: new Date().toISOString(),
  };
  productos.push(nuevo);
  await escribirColeccion(ARCHIVO, productos);
  return nuevo;
}

export async function actualizarProductoTienda(
  id: string,
  datos: Partial<Omit<ProductoTienda, "id" | "creadoEn">>,
): Promise<ProductoTienda | undefined> {
  const productos = await listarProductosTienda();
  const idx = productos.findIndex((p) => p.id === id);
  if (idx === -1) return undefined;
  productos[idx] = { ...productos[idx], ...datos };
  await escribirColeccion(ARCHIVO, productos);
  return productos[idx];
}

export async function eliminarProductoTienda(id: string): Promise<boolean> {
  const productos = await listarProductosTienda();
  const siguiente = productos.filter((p) => p.id !== id);
  if (siguiente.length === productos.length) return false;
  await escribirColeccion(ARCHIVO, siguiente);
  return true;
}

// Reserva stock al confirmarse una compra. Si el stock llega a 0, el
// producto pasa a AGOTADO automáticamente.
export async function descontarStockTienda(id: string, cantidad: number): Promise<ProductoTienda> {
  const productos = await listarProductosTienda();
  const idx = productos.findIndex((p) => p.id === id);
  if (idx === -1) throw new Error("Producto no encontrado.");
  const producto = productos[idx];
  if (producto.estado !== "DISPONIBLE" || producto.stock < cantidad) {
    throw new Error("Este producto ya no tiene stock disponible.");
  }
  const stockRestante = producto.stock - cantidad;
  productos[idx] = {
    ...producto,
    stock: stockRestante,
    estado: stockRestante <= 0 ? "AGOTADO" : producto.estado,
  };
  await escribirColeccion(ARCHIVO, productos);
  return productos[idx];
}
