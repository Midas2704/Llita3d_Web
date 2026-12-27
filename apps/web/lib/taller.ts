import { apiFetch, ApiError } from "./apiClient";
import { obtenerTokenStaff } from "./session";
import {
  compararOrdenCola,
  ESTADOS_ORDEN_TALLER,
  esUrgente,
  ETIQUETAS_ESTADO_TALLER,
  horasRestantesImpresion,
  HORAS_URGENTE,
  IMPRESORAS,
  type EstadoOrdenTaller,
  type EventoOrdenTaller,
  type Impresora,
  type OrdenTaller,
} from "./estadosTaller";
import type { Pedido } from "./estados";

export { ESTADOS_ORDEN_TALLER, ETIQUETAS_ESTADO_TALLER, IMPRESORAS, compararOrdenCola, esUrgente, horasRestantesImpresion, HORAS_URGENTE };
export type { EstadoOrdenTaller, EventoOrdenTaller, Impresora, OrdenTaller };

// Órdenes de producción del módulo Taller (E04), dominio PRO. Antes en
// archivo local, ahora en Postgres (ver apps/api/app/models/produccion.py).
// Solo staff con rol SUPERADMIN/PRODUCCION puede leer o escribir.

export async function listarOrdenesTaller(): Promise<OrdenTaller[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  try {
    return await apiFetch<OrdenTaller[]>("/taller", { token });
  } catch {
    return [];
  }
}

export async function obtenerOrdenTaller(id: string): Promise<OrdenTaller | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  try {
    return await apiFetch<OrdenTaller>(`/taller/${encodeURIComponent(id)}`, { token });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}

export async function obtenerOrdenTallerDePedido(pedidoId: string): Promise<OrdenTaller | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  try {
    const orden = await apiFetch<OrdenTaller | null>(`/taller/pedido/${encodeURIComponent(pedidoId)}`, {
      token,
    });
    return orden ?? undefined;
  } catch {
    return undefined;
  }
}

// Cola por máquina (EN_COLA/IMPRIMIENDO de esa impresora, ordenadas según
// prioridad manual y, en su defecto, fecha de entrega más próxima).
export async function listarColaImpresora(impresora: Impresora): Promise<OrdenTaller[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  return apiFetch<OrdenTaller[]>(`/taller/cola/${encodeURIComponent(impresora)}`, { token });
}

export async function crearOrdenTaller(datos: {
  pedidoId?: string | null;
  pedidoReferencia?: string | null;
  productoNombre: string;
  cantidad: number;
  fechaEntregaEstimada?: string | null;
  tiempoEstimadoHoras?: number | null;
}): Promise<OrdenTaller | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<OrdenTaller>("/taller", { method: "POST", token, body: datos });
}

// RN (E04, supuesto): al pasar un pedido a EN_PRODUCCION desde /admin/pedidos, se
// crea automáticamente una orden de taller si aún no existe una para ese pedido.
// A confirmar con el negocio si la creación debe ser manual en vez de automática.
export async function crearOrdenTallerDesdePedidoSiNoExiste(pedido: Pedido): Promise<OrdenTaller | null> {
  const existente = await obtenerOrdenTallerDePedido(pedido.id);
  if (existente) return null;
  const nueva = await crearOrdenTaller({
    pedidoId: pedido.id,
    pedidoReferencia: pedido.referencia,
    productoNombre: pedido.productoNombre,
    cantidad: pedido.cantidad,
  });
  return nueva ?? null;
}

export async function actualizarOrdenTaller(
  id: string,
  datos: {
    estado?: EstadoOrdenTaller;
    impresora?: Impresora | null;
    materialUsado?: string | null;
    gramosUsados?: number | null;
    fechaEntregaEstimada?: string | null;
    tiempoEstimadoHoras?: number | null;
    nota?: string;
  },
): Promise<OrdenTaller | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  try {
    return await apiFetch<OrdenTaller>(`/taller/${encodeURIComponent(id)}`, {
      method: "PATCH",
      token,
      body: datos,
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}

// Reordenar manualmente la cola de una impresora (botones arriba/abajo del
// panel /admin/taller/cola).
export async function moverOrdenEnCola(
  impresora: Impresora,
  id: string,
  direccion: "arriba" | "abajo",
): Promise<OrdenTaller[] | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  try {
    return await apiFetch<OrdenTaller[]>(
      `/taller/cola/${encodeURIComponent(impresora)}/${encodeURIComponent(id)}`,
      { method: "PATCH", token, body: { direccion } },
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}
