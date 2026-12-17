import { leerColeccion, escribirColeccion } from "./store";
import {
  ESTADOS_PEDIDO,
  ETIQUETAS_ESTADO,
  type EstadoPedido,
  type EventoHistorial,
  type Pedido,
} from "./estados";

export { ESTADOS_PEDIDO, ETIQUETAS_ESTADO };
export type { EstadoPedido, EventoHistorial, Pedido };

// Pedidos de ejemplo mientras no exista el módulo de Producción/CRM (E03/E04) real.
// El flujo de estados es un supuesto razonable sobre la especificación, a confirmar
// con el negocio: SOLICITADO -> EN_COTIZACION -> COTIZADO -> EN_PRODUCCION -> LISTO -> ENTREGADO,
// con CANCELADO como estado terminal alternativo.
const ARCHIVO = "pedidos.json";

const SEMILLA: Pedido[] = [
  {
    id: "ped-1001",
    referencia: "SOL-20261105-AB3K9",
    clienteEmail: "camila@example.com",
    productoSlug: "medalla-circular-deportiva",
    productoNombre: "Medalla circular deportiva",
    cantidad: 120,
    estado: "EN_PRODUCCION",
    total: 162000,
    creadoEn: "2026-11-05T14:20:00.000Z",
    historial: [
      { estado: "SOLICITADO", fecha: "2026-11-05T14:20:00.000Z" },
      { estado: "EN_COTIZACION", fecha: "2026-11-06T09:00:00.000Z" },
      { estado: "COTIZADO", fecha: "2026-11-07T11:30:00.000Z", nota: "Cotización enviada por correo." },
      { estado: "EN_PRODUCCION", fecha: "2026-11-10T08:00:00.000Z", nota: "Impresión iniciada en impresora A1." },
    ],
  },
  {
    id: "ped-1002",
    referencia: "SOL-20261201-TT02X",
    clienteEmail: "camila@example.com",
    productoSlug: "llavero-nfc-digital",
    productoNombre: "Llavero NFC digital",
    cantidad: 30,
    estado: "SOLICITADO",
    total: null,
    creadoEn: "2026-12-01T10:05:00.000Z",
    historial: [{ estado: "SOLICITADO", fecha: "2026-12-01T10:05:00.000Z" }],
  },
  {
    id: "ped-0998",
    referencia: "SOL-20261015-QQ771",
    clienteEmail: "camila@example.com",
    productoSlug: "trofeo-copa-personalizada",
    productoNombre: "Trofeo copa personalizada",
    cantidad: 5,
    estado: "ENTREGADO",
    total: 45000,
    creadoEn: "2026-10-15T09:00:00.000Z",
    historial: [
      { estado: "SOLICITADO", fecha: "2026-10-15T09:00:00.000Z" },
      { estado: "EN_COTIZACION", fecha: "2026-10-15T16:00:00.000Z" },
      { estado: "COTIZADO", fecha: "2026-10-16T10:00:00.000Z" },
      { estado: "EN_PRODUCCION", fecha: "2026-10-18T08:00:00.000Z" },
      { estado: "LISTO", fecha: "2026-10-22T08:00:00.000Z" },
      { estado: "ENTREGADO", fecha: "2026-10-24T13:00:00.000Z", nota: "Retirado en taller." },
    ],
  },
];

export async function listarPedidos(): Promise<Pedido[]> {
  return leerColeccion(ARCHIVO, SEMILLA);
}

export async function listarPedidosDeCliente(email: string): Promise<Pedido[]> {
  const pedidos = await listarPedidos();
  return pedidos
    .filter((p) => p.clienteEmail.toLowerCase() === email.toLowerCase())
    .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));
}

export async function obtenerPedido(id: string): Promise<Pedido | undefined> {
  const pedidos = await listarPedidos();
  return pedidos.find((p) => p.id === id);
}

export async function actualizarEstadoPedido(
  id: string,
  estado: EstadoPedido,
  nota?: string,
  total?: number | null,
): Promise<Pedido | undefined> {
  const pedidos = await listarPedidos();
  const idx = pedidos.findIndex((p) => p.id === id);
  if (idx === -1) return undefined;
  const pedido = pedidos[idx];
  pedido.estado = estado;
  if (total !== undefined) pedido.total = total;
  pedido.historial.push({ estado, fecha: new Date().toISOString(), nota: nota || undefined });
  await escribirColeccion(ARCHIVO, pedidos);
  return pedido;
}
