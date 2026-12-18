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

// Métodos de pago. Por ahora solo TRANSFERENCIA está habilitada: no hay RUT,
// razón social ni credenciales para contratar una pasarela real todavía.
// WEBPAY y MERCADOPAGO quedan declarados para que el checkout ya muestre la
// opción (deshabilitada, "Próximamente") y no haya que rediseñar la UI cuando
// se contraten. Ver lib/pagos.ts: procesarPago().
export const METODOS_PAGO = ["TRANSFERENCIA", "WEBPAY", "MERCADOPAGO"] as const;
export type MetodoPago = (typeof METODOS_PAGO)[number];
export const METODOS_PAGO_HABILITADOS: MetodoPago[] = ["TRANSFERENCIA"];

export const ETIQUETAS_METODO_PAGO: Record<MetodoPago, string> = {
  TRANSFERENCIA: "Transferencia bancaria",
  WEBPAY: "Webpay Plus (Transbank)",
  MERCADOPAGO: "Mercado Pago",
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
  pago?: Pago;
  calificacion?: Calificacion | null;
};
