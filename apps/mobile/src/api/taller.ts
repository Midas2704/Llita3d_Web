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
