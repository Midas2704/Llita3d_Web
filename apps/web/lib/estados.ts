// Tipos y constantes de pedidos, separados de lib/pedidos.ts (que usa fs/node)
// para poder importarlos también desde componentes cliente sin arrastrar el
// almacenamiento de archivos al bundle del navegador.
export const ESTADOS_PEDIDO = [
  "SOLICITADO",
  "EN_COTIZACION",
  "COTIZADO",
  "EN_PRODUCCION",
  "LISTO",
  "ENTREGADO",
  "CANCELADO",
] as const;

export type EstadoPedido = (typeof ESTADOS_PEDIDO)[number];

export const ETIQUETAS_ESTADO: Record<EstadoPedido, string> = {
  SOLICITADO: "Solicitado",
  EN_COTIZACION: "En cotización",
  COTIZADO: "Cotizado",
  EN_PRODUCCION: "En producción",
  LISTO: "Listo para retiro/envío",
  ENTREGADO: "Entregado",
  CANCELADO: "Cancelado",
};

export type EventoHistorial = {
  estado: EstadoPedido;
  fecha: string;
  nota?: string;
};

export type Pedido = {
  id: string;
  referencia: string;
  clienteEmail: string;
  productoSlug: string;
  productoNombre: string;
  cantidad: number;
  estado: EstadoPedido;
  total: number | null;
  creadoEn: string;
  historial: EventoHistorial[];
};
