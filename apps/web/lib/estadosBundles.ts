// Tipos y constantes del módulo Bundles/packs, separados de lib/bundles.ts
// (que usa fs/node) para poder importarlos también desde componentes
// cliente. Mismo patrón que lib/estadosTienda.ts.
export { ESTADOS_PRODUCTO_TIENDA as ESTADOS_BUNDLE } from "./estadosTienda";
export { ETIQUETAS_ESTADO_TIENDA as ETIQUETAS_ESTADO_BUNDLE } from "./estadosTienda";
export type { EstadoProductoTienda as EstadoBundle } from "./estadosTienda";

export type TipoProductoBundle = "catalogo" | "tienda";

export type BundleItem = {
  productoTipo: TipoProductoBundle;
  productoId: string;
  productoNombre: string;
  precioUnitario: number;
  cantidad: number;
};

export type Bundle = {
  id: string;
  nombre: string;
  descripcion: string;
  imagen: string | null;
  precio: number;
  precioNormal: number;
  ahorro: number;
  estado: import("./estadosTienda").EstadoProductoTienda;
  stock: number;
  visible: boolean;
  items: BundleItem[];
  creadoEn: string;
};

export type BundleItemInput = {
  productoTipo: TipoProductoBundle;
  productoId: string;
  cantidad: number;
};
