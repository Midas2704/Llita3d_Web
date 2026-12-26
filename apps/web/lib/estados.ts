// Tipos y constantes de pedidos, separados de lib/pedidos.ts (que usa fs/node)
// para poder importarlos también desde componentes cliente sin arrastrar el
// almacenamiento de archivos al bundle del navegador.
//
// E05 (checkout/pago) agrega RECHAZADO (el COMERCIAL rechaza la cotización),
// PENDIENTE_PAGO (el cliente eligió un método de pago y está esperando
// confirmación) y PAGADO (el pago fue confirmado, antes de pasar a producción).
// Condiciones de pago (ver /admin/configuracion/pagos): los pedidos
// personalizados (origen=PERSONALIZADO) pagan en 2 etapas (adelanto al
// aprobar la cotización, saldo al recibir el producto), por eso hay 2
// estados de "pagado" (PAGADO_PARCIALMENTE tras el adelanto,
// PAGADO_COMPLETO tras el saldo). PAGADO sigue siendo 100% de una vez
// (tienda/compra directa, origen=TIENDA, que no tiene excepciones).
export const ESTADOS_PEDIDO = [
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
] as const;

export type EstadoPedido = (typeof ESTADOS_PEDIDO)[number];

export const ETIQUETAS_ESTADO: Record<EstadoPedido, string> = {
  SOLICITADO: "Solicitado",
  EN_COTIZACION: "En cotización",
  COTIZADO: "Cotizado",
  RECHAZADO: "Cotización rechazada",
  PENDIENTE_PAGO: "Pendiente de pago",
  PAGADO: "Pago confirmado",
  PAGADO_PARCIALMENTE: "Adelanto pagado",
  PAGADO_COMPLETO: "Pagado por completo",
  EN_PRODUCCION: "En producción",
  LISTO: "Listo para retiro/envío",
  ENTREGADO: "Entregado",
  CANCELADO: "Cancelado",
};

export const ORIGENES_PEDIDO = ["PERSONALIZADO", "TIENDA"] as const;
export type OrigenPedido = (typeof ORIGENES_PEDIDO)[number];

export const TIPOS_PAGO = ["COMPLETO", "ADELANTO", "SALDO", "CUOTA", "MANUAL"] as const;
export type TipoPago = (typeof TIPOS_PAGO)[number];
export const ETIQUETAS_TIPO_PAGO: Record<TipoPago, string> = {
  COMPLETO: "Pago completo",
  ADELANTO: "Adelanto",
  SALDO: "Saldo restante",
  CUOTA: "Cuota",
  MANUAL: "Pago registrado manualmente",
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
  etapa: TipoPago;
  totalBase: number;
  totalPedido: number;
  descuentoTransferenciaPct: number;
  opciones: OpcionPago[];
  // Solo si etapa === "CUOTA": qué cuota del plan es esta y cuántas hay en total.
  cuotaNumero?: number | null;
  cuotasTotal?: number | null;
};

const API_PUBLIC_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

// Las imágenes que sube el backend (comprobantes de pago, fotos de
// portafolio, etc.) se guardan como rutas relativas (/uploads/...): hay que
// resolverlas contra la URL pública de la API para poder mostrarlas.
export function urlArchivoApi(ruta: string): string {
  return new URL(ruta, API_PUBLIC_URL).toString();
}

export type Pago = {
  tipo: TipoPago;
  metodo: MetodoPago;
  monto: number;
  referencia: string;
  instrucciones: string;
  creadoEn: string;
  confirmadoEn?: string;
  notaConfirmacion?: string;
  comprobanteUrl?: string | null;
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

// Una cuota de un plan de pago en cuotas (pedidos grandes, ver
// /admin/configuracion/pagos). `pagada` viene calculado desde el backend
// (comparando el acumulado de cuotas con lo que el pedido ya tiene pagado).
export type Cuota = {
  numero: number;
  monto: number;
  vencimiento: string;
  pagada: boolean;
};

export type Pedido = {
  id: string;
  referencia: string;
  tokenTracking: string;
  clienteEmail: string;
  productoSlug: string;
  productoNombre: string;
  cantidad: number;
  estado: EstadoPedido;
  origen: OrigenPedido;
  total: number | null;
  regionEnvio?: string | null;
  costoEnvio?: number | null;
  fechaEntregaDeseada?: string | null;
  recargoDinamicoPct?: number | null;
  recargoDinamicoDetalle?: string | null;
  prioridad: number;
  etiquetas?: string[];
  creadoEn: string;
  historial: EventoHistorial[];
  pagos: Pago[];
  pago?: Pago;
  totalPagado: number;
  saldoPendiente?: number | null;
  calificacion?: Calificacion | null;
  items?: ItemPedido[];
  cuotas?: Cuota[];
};

// Vista pública (sin login) de un pedido por su tokenTracking: ver
// GET /pedidos/track/{token} y /pedido/[token].
export type EnvioTracking = {
  transportista: string | null;
  tracking: string | null;
  estado: string;
};

export type PedidoTracking = {
  referencia: string;
  productoNombre: string;
  cantidad: number;
  estado: EstadoPedido;
  creadoEn: string;
  historial: EventoHistorial[];
  envio?: EnvioTracking | null;
};
