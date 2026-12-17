import { leerColeccion, escribirColeccion } from "./store";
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

// Envíos del módulo Logística (E07), con almacenamiento temporal en archivo
// local mientras no exista el backend FastAPI/Postgres de Logística (rol
// LOGISTICA, ver apps/api/app/models/rbac.py). Sin integración real con
// transportistas (API de tracking): el número de seguimiento se registra a
// mano. Ver lib/store.ts.
const ARCHIVO = "envios.json";

const SEMILLA: Envio[] = [
  {
    id: "env-6001",
    pedidoId: "ped-0998",
    pedidoReferencia: "SOL-20261015-QQ771",
    transportista: "Retiro en taller",
    tracking: null,
    estado: "ENTREGADO",
    creadoEn: "2026-10-22T08:00:00.000Z",
    historial: [
      { estado: "PREPARANDO", fecha: "2026-10-22T08:00:00.000Z" },
      { estado: "ENTREGADO", fecha: "2026-10-24T13:00:00.000Z", nota: "Retirado en taller." },
    ],
  },
];

export async function listarEnvios(): Promise<Envio[]> {
  return leerColeccion(ARCHIVO, SEMILLA);
}

export async function obtenerEnvio(id: string): Promise<Envio | undefined> {
  const envios = await listarEnvios();
  return envios.find((e) => e.id === id);
}

export async function obtenerEnvioDePedido(pedidoId: string): Promise<Envio | undefined> {
  const envios = await listarEnvios();
  return envios.find((e) => e.pedidoId === pedidoId);
}

// RN (E07, supuesto): el envío se crea la primera vez que el equipo de
// logística carga datos para un pedido (transportista/tracking/estado), no
// automáticamente al pasar a LISTO, porque no todos los pedidos requieren
// despacho (algunos son retiro en taller). A confirmar con el negocio.
export async function actualizarEnvioDePedido(
  pedido: Pedido,
  datos: {
    transportista?: string | null;
    tracking?: string | null;
    estado?: EstadoEnvio;
    nota?: string;
  },
): Promise<Envio> {
  const envios = await listarEnvios();
  const idx = envios.findIndex((e) => e.pedidoId === pedido.id);
  const ahora = new Date().toISOString();

  let envio: Envio;
  if (idx === -1) {
    envio = {
      id: `env-${Date.now()}`,
      pedidoId: pedido.id,
      pedidoReferencia: pedido.referencia,
      transportista: datos.transportista ?? null,
      tracking: datos.tracking ?? null,
      estado: datos.estado ?? "PREPARANDO",
      creadoEn: ahora,
      historial: [{ estado: datos.estado ?? "PREPARANDO", fecha: ahora, nota: datos.nota || undefined }],
    };
    envios.push(envio);
  } else {
    envio = envios[idx];
    if (datos.transportista !== undefined) envio.transportista = datos.transportista;
    if (datos.tracking !== undefined) envio.tracking = datos.tracking;
    if (datos.estado !== undefined && datos.estado !== envio.estado) {
      envio.estado = datos.estado;
      envio.historial.push({ estado: datos.estado, fecha: ahora, nota: datos.nota || undefined });
    }
  }

  await escribirColeccion(ARCHIVO, envios);
  return envio;
}
