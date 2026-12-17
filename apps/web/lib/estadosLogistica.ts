// Tipos y constantes del módulo Logística (E07), separados de lib/logistica.ts
// (que usa fs/node) para poder importarlos también desde componentes cliente.
export const ESTADOS_ENVIO = ["PREPARANDO", "EN_CAMINO", "ENTREGADO", "DEVUELTO"] as const;
export type EstadoEnvio = (typeof ESTADOS_ENVIO)[number];

export const ETIQUETAS_ESTADO_ENVIO: Record<EstadoEnvio, string> = {
  PREPARANDO: "Preparando envío",
  EN_CAMINO: "En camino",
  ENTREGADO: "Entregado",
  DEVUELTO: "Devuelto",
};

export type EventoEnvio = {
  estado: EstadoEnvio;
  fecha: string;
  nota?: string;
};

export type Envio = {
  id: string;
  pedidoId: string;
  pedidoReferencia: string;
  transportista: string | null;
  tracking: string | null;
  estado: EstadoEnvio;
  creadoEn: string;
  historial: EventoEnvio[];
};
