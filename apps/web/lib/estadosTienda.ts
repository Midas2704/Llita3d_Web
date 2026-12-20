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
};
