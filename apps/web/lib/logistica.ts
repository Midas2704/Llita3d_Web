import { apiFetch } from "./apiClient";
import { obtenerTokenCliente, obtenerTokenStaff } from "./session";
import {
  ESTADOS_ENVIO,
  ETIQUETAS_ESTADO_ENVIO,
  type Envio,
  type EstadoEnvio,
  type EventoEnvio,
} from "./estadosLogistica";
import type { Pedido } from "./estados";

export { ESTADOS_ENVIO, ETIQUETAS_ESTADO_ENVIO };
export type { Envio, EstadoEnvio, EventoEnvio };

// Envíos del módulo Logística (E07), dominio LOG. Antes en archivo local,
// ahora en Postgres (ver apps/api/app/models/logistica.py). Lectura de
// listado/detalle por id: staff con rol SUPERADMIN/COMERCIAL/LOGISTICA.
// obtenerEnvioDePedido también la usa el cliente dueño del pedido desde
// /mi-cuenta (mismo patrón que lib/pedidos.ts: prueba token de staff y si no
// hay, token de cliente).

export async function listarEnvios(): Promise<Envio[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  return apiFetch<Envio[]>("/logistica/envios", { token });
}

export async function obtenerEnvio(id: string): Promise<Envio | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  try {
    return await apiFetch<Envio>(`/logistica/envios/${encodeURIComponent(id)}`, { token });
  } catch {
    return undefined;
  }
}

export async function obtenerEnvioDePedido(pedidoId: string): Promise<Envio | undefined> {
  const staffToken = await obtenerTokenStaff();
  const clienteToken = staffToken ? undefined : await obtenerTokenCliente();
  const token = staffToken ?? clienteToken;
  if (!token) return undefined;
  try {
    const envio = await apiFetch<Envio | null>(`/logistica/envios/pedido/${encodeURIComponent(pedidoId)}`, {
      token,
    });
    return envio ?? undefined;
  } catch {
    return undefined;
  }
}

// RN (E07, supuesto): el envío se crea la primera vez que el equipo de
// logística carga datos para un pedido, no automáticamente al pasar a LISTO.
export async function actualizarEnvioDePedido(
  pedido: Pedido,
  datos: {
    transportista?: string | null;
    tracking?: string | null;
    estado?: EstadoEnvio;
    nota?: string;
  },
): Promise<Envio> {
  const token = await obtenerTokenStaff();
  if (!token) throw new Error("No autenticado.");
  return apiFetch<Envio>(`/logistica/envios/pedido/${encodeURIComponent(pedido.id)}`, {
    method: "PATCH",
    token,
    body: datos,
  });
}
