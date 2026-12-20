// Tipos y constantes de pedidos, separados de lib/pedidos.ts (que usa fs/node)
// para poder importarlos también desde componentes cliente sin arrastrar el
// almacenamiento de archivos al bundle del navegador.
//
// E05 (checkout/pago) agrega RECHAZADO (el COMERCIAL rechaza la cotización),
// PENDIENTE_PAGO (el cliente eligió un método de pago y está esperando
// confirmación) y PAGADO (el pago fue confirmado, antes de pasar a producción).
export const ESTADOS_PEDIDO = [
  "SOLICITADO",
  "EN_COTIZACION",
  "COTIZADO",
  "RECHAZADO",
  "PENDIENTE_PAGO",
  "PAGADO",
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
  RECHAZADO: "Cotización rechazada",
  PENDIENTE_PAGO: "Pendiente de pago",
  PAGADO: "Pago confirmado",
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

// Métodos de pago. TRANSFERENCIA siempre está habilitada. MERCADOPAGO y FLOW
// dependen de credenciales configuradas en apps/api (MP_ACCESS_TOKEN,
// FLOW_API_KEY): si faltan, el checkout (CheckoutForm) las muestra como
// "Próximamente" según lo que devuelva GET /pedidos/{id}/pago/opciones.
// WEBPAY queda declarado por compatibilidad con pedidos antiguos (enum de
// Postgres), pero ya no se ofrece como opción nueva en el checkout.
export const METODOS_PAGO = ["TRANSFERENCIA", "WEBPAY", "MERCADOPAGO", "FLOW"] as const;
export type MetodoPago = (typeof METODOS_PAGO)[number];
export const METODOS_PAGO_HABILITADOS: MetodoPago[] = ["TRANSFERENCIA"];

export const ETIQUETAS_METODO_PAGO: Record<MetodoPago, string> = {
  TRANSFERENCIA: "Transferencia bancaria",
  WEBPAY: "Webpay Plus (Transbank)",
  MERCADOPAGO: "Mercado Pago",
  FLOW: "Flow",
};

// Medios que CheckoutForm ofrece como cards, en el orden pedido por Jefa.
// WEBPAY no se incluye: no se seguirá contratando, solo queda en el enum por
// pedidos antiguos que ya lo usaron.
export const METODOS_PAGO_CHECKOUT = ["MERCADOPAGO", "FLOW", "TRANSFERENCIA"] as const satisfies readonly MetodoPago[];

// Precio final por cada medio de pago para un pedido, calculado en el
// backend (ver GET /pedidos/{id}/pago/opciones): transferencia tiene
// descuento porque evita la comisión de pasarela.
export type OpcionPago = {
  metodo: MetodoPago;
  habilitado: boolean;
  monto: number;
};

export type OpcionesPago = {
  totalBase: number;
  descuentoTransferenciaPct: number;
  opciones: OpcionPago[];
};

export type Pago = {
  metodo: MetodoPago;
  monto: number;
  referencia: string;
  instrucciones: string;
  creadoEn: string;
  confirmadoEn?: string;
  notaConfirmacion?: string;
};

// Calificación (1-5 estrellas + comentario opcional) que el cliente deja al
// recibir un pedido (estado ENTREGADO). Ver apps/api .../pedidos.py.
export type Calificacion = {
  estrellas: number;
  comentario?: string | null;
  creadoEn: string;
};

// Desglose de un pedido con más de un producto (compra desde el carrito de
// /tienda). productoNombre/cantidad/total del pedido siguen siendo un
// resumen agregado; items trae el detalle por producto cuando hay más de uno.
export type ItemPedido = {
  productoSlug: string;
  productoNombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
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
  regionEnvio?: string | null;
  costoEnvio?: number | null;
  creadoEn: string;
  historial: EventoHistorial[];
  pago?: Pago;
  calificacion?: Calificacion | null;
  items?: ItemPedido[];
};
