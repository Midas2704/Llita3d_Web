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
  // Cola por máquina: fecha estimada de entrega del pedido (para ordenar qué
  // imprimir primero) y tiempo estimado de impresión en horas (para calcular
  // cuánto falta mientras IMPRIMIENDO). horaInicioImpresion se fija solo al
  // entrar a IMPRIMIENDO. prioridad permite reordenar manualmente dentro de
  // una misma impresora (menor = se imprime antes); null = sin reordenar a
  // mano todavía, se ordena solo por fecha de entrega.
  fechaEntregaEstimada: string | null;
  tiempoEstimadoHoras: number | null;
  horaInicioImpresion: string | null;
  prioridad: number | null;
  creadoEn: string;
  historial: EventoOrdenTaller[];
};

// Umbral de "urgente" en la cola por máquina: entrega en menos de 48 horas.
export const HORAS_URGENTE = 48;

export function esUrgente(orden: OrdenTaller, ahora: Date = new Date()): boolean {
  if (!orden.fechaEntregaEstimada) return false;
  if (orden.estado === "TERMINADO" || orden.estado === "FALLIDO") return false;
  const horasRestantes = (new Date(orden.fechaEntregaEstimada).getTime() - ahora.getTime()) / 3_600_000;
  return horasRestantes <= HORAS_URGENTE;
}

// Orden de la cola de una impresora: prioridad manual primero (si existe),
// luego fecha de entrega más próxima (sin fecha al final), luego antigüedad.
export function compararOrdenCola(a: OrdenTaller, b: OrdenTaller): number {
  if (a.prioridad != null && b.prioridad != null && a.prioridad !== b.prioridad) {
    return a.prioridad - b.prioridad;
  }
  if (a.prioridad != null && b.prioridad == null) return -1;
  if (a.prioridad == null && b.prioridad != null) return 1;

  if (a.fechaEntregaEstimada && b.fechaEntregaEstimada) {
    const diff = new Date(a.fechaEntregaEstimada).getTime() - new Date(b.fechaEntregaEstimada).getTime();
    if (diff !== 0) return diff;
  } else if (a.fechaEntregaEstimada && !b.fechaEntregaEstimada) {
    return -1;
  } else if (!a.fechaEntregaEstimada && b.fechaEntregaEstimada) {
    return 1;
  }

  return new Date(a.creadoEn).getTime() - new Date(b.creadoEn).getTime();
}

export function horasRestantesImpresion(orden: OrdenTaller, ahora: Date = new Date()): number | null {
  if (orden.estado !== "IMPRIMIENDO" || orden.tiempoEstimadoHoras == null || !orden.horaInicioImpresion) {
    return null;
  }
  const horasTranscurridas = (ahora.getTime() - new Date(orden.horaInicioImpresion).getTime()) / 3_600_000;
  return Math.max(0, orden.tiempoEstimadoHoras - horasTranscurridas);
}
