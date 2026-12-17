// Tipos y constantes de órdenes de taller (E04), separados de lib/taller.ts
// (que usa fs/node) para poder importarlos también desde componentes cliente.
export const ESTADOS_ORDEN_TALLER = ["EN_COLA", "IMPRIMIENDO", "TERMINADO", "FALLIDO"] as const;
export type EstadoOrdenTaller = (typeof ESTADOS_ORDEN_TALLER)[number];

export const ETIQUETAS_ESTADO_TALLER: Record<EstadoOrdenTaller, string> = {
  EN_COLA: "En cola",
  IMPRIMIENDO: "Imprimiendo",
  TERMINADO: "Terminado",
  FALLIDO: "Fallido",
};

// SUPUESTO: parque de impresión según la especificación (2 Bambu Lab A1 con AMS).
// A confirmar con el negocio si se agregan más impresoras.
export const IMPRESORAS = ["Bambu Lab A1 · #1", "Bambu Lab A1 · #2"] as const;
export type Impresora = (typeof IMPRESORAS)[number];

export type EventoOrdenTaller = {
  estado: EstadoOrdenTaller;
  fecha: string;
  nota?: string;
};

export type OrdenTaller = {
  id: string;
  pedidoId: string | null;
  pedidoReferencia: string | null;
  productoNombre: string;
  cantidad: number;
  estado: EstadoOrdenTaller;
  impresora: Impresora | null;
  materialUsado: string | null;
  gramosUsados: number | null;
  creadoEn: string;
  historial: EventoOrdenTaller[];
};
