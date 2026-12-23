export type EstadoPedido =
  | "SOLICITADO"
  | "EN_COTIZACION"
  | "COTIZADO"
  | "RECHAZADO"
  | "PENDIENTE_PAGO"
  | "PAGADO"
  | "PAGADO_PARCIALMENTE"
  | "PAGADO_COMPLETO"
  | "EN_PRODUCCION"
  | "LISTO"
  | "ENTREGADO"
  | "CANCELADO";

// Transiciones manuales que tienen sentido desde la app para el personal de
// atención (coinciden con las que ya usa /admin/pedidos en apps/web). Pasar
// de SOLICITADO a COTIZADO exige definir un total: la app pide el total con
// el mismo formulario antes de llamar a PATCH /pedidos/{id}/estado.
export const ESTADOS_PEDIDO: EstadoPedido[] = [
  "SOLICITADO",
  "EN_COTIZACION",
  "COTIZADO",
  "RECHAZADO",
  "PENDIENTE_PAGO",
  "PAGADO",
  "PAGADO_PARCIALMENTE",
  "PAGADO_COMPLETO",
  "EN_PRODUCCION",
  "LISTO",
  "ENTREGADO",
  "CANCELADO",
];

export const ETIQUETA_ESTADO: Record<EstadoPedido, string> = {
  SOLICITADO: "Solicitado",
  EN_COTIZACION: "En cotización",
  COTIZADO: "Cotizado",
  RECHAZADO: "Rechazado",
  PENDIENTE_PAGO: "Pendiente de pago",
  PAGADO: "Pagado",
  PAGADO_PARCIALMENTE: "Pagado parcialmente",
  PAGADO_COMPLETO: "Pagado completo",
  EN_PRODUCCION: "En producción",
  LISTO: "Listo",
  ENTREGADO: "Entregado",
  CANCELADO: "Cancelado",
};

export interface EventoHistorial {
  estado: EstadoPedido;
  fecha: string;
  nota: string | null;
}

export interface Pago {
  tipo: string;
  metodo: string;
  monto: number;
  referencia: string;
  confirmadoEn?: string | null;
  notaConfirmacion?: string | null;
}

export interface ItemPedido {
  productoSlug: string;
  productoNombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface Pedido {
  id: string;
  referencia: string;
  clienteEmail: string;
  productoSlug: string;
  productoNombre: string;
  cantidad: number;
  estado: EstadoPedido;
  origen: string;
  total: number | null;
  regionEnvio: string | null;
  costoEnvio: number | null;
  creadoEn: string;
  historial: EventoHistorial[];
  pagos: Pago[];
  totalPagado: number;
  saldoPendiente: number | null;
  items: ItemPedido[];
}

export interface Usuario {
  id: string;
  email: string;
  fullName: string;
  roles: string[];
}
