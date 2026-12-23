import { apiRequest } from "./client";

export interface OrdenTaller {
  id: string;
  pedidoId: string | null;
  pedidoReferencia: string | null;
  productoNombre: string;
  cantidad: number;
  estado: string;
  impresora: string | null;
  materialUsado: string | null;
  gramosUsados: number | null;
  fechaEntregaEstimada: string | null;
  tiempoEstimadoHoras: number | null;
  horaInicioImpresion: string | null;
  prioridad: number | null;
  creadoEn: string;
}

export async function listarOrdenesTaller(): Promise<OrdenTaller[]> {
  return apiRequest<OrdenTaller[]>("/taller");
}

// Usado por el Temporizador de impresión al "vincular a pedido": guarda el
// tiempo estimado calculado en la orden de taller real (si el pedido ya
// tiene una). No crea órdenes nuevas, solo actualiza una existente.
export async function actualizarTiempoEstimadoOrden(
  ordenId: string,
  tiempoEstimadoHoras: number,
): Promise<OrdenTaller> {
  return apiRequest<OrdenTaller>(`/taller/${ordenId}`, {
    method: "PATCH",
    body: { tiempoEstimadoHoras },
  });
}
