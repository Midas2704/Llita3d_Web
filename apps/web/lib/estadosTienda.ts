// Tipos y constantes del módulo Tienda / compra inmediata, separados de
// lib/tienda.ts (que usa fs/node) para poder importarlos también desde
// componentes cliente.
export const ESTADOS_PRODUCTO_TIENDA = [
  "DISPONIBLE",
  "AGOTADO",
  "EN_PRODUCCION",
  "PROXIMAMENTE",
] as const;
export type EstadoProductoTienda = (typeof ESTADOS_PRODUCTO_TIENDA)[number];

export const ETIQUETAS_ESTADO_TIENDA: Record<EstadoProductoTienda, string> = {
  DISPONIBLE: "Disponible",
  AGOTADO: "Agotado",
  EN_PRODUCCION: "En producción",
  PROXIMAMENTE: "Próximamente",
};

export type ProductoTienda = {
  id: string;
  nombre: string;
  descripcion: string;
  categoriaSlug: string;
  precio: number;
  precioOriginal?: number | null;
  descuentoPct?: number | null;
  estado: EstadoProductoTienda;
  stock: number;
  imagen: string | null;
  visible: boolean;
  creadoEn: string;
  esNuevo: boolean;
  esPopular: boolean;
  stockBajo: boolean;
};

// Disponibilidad vista por el cliente en /tienda: distingue lo que hay
// armado y listo (entrega inmediata) de lo que habría que fabricar (por
// encargo), sin exponer los estados internos de gestión (EN_PRODUCCION,
// PROXIMAMENTE, etc.) que solo le sirven al panel admin.
export const DISPONIBILIDADES = ["INMEDIATA", "ENCARGO", "SIN_STOCK"] as const;
export type Disponibilidad = (typeof DISPONIBILIDADES)[number];

export function disponibilidadTienda(producto: Pick<ProductoTienda, "estado" | "stock">): Disponibilidad {
  if (producto.estado === "AGOTADO") return "SIN_STOCK";
  if (producto.estado === "DISPONIBLE" && producto.stock > 0) return "INMEDIATA";
  return "ENCARGO";
}

export const ETIQUETAS_DISPONIBILIDAD: Record<Disponibilidad, string> = {
  INMEDIATA: "Entrega inmediata",
  ENCARGO: "Por encargo",
  SIN_STOCK: "Sin stock",
};
