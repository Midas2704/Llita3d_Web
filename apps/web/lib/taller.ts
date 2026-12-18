import { leerColeccion, escribirColeccion } from "./store";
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

// Órdenes de producción del módulo Taller (E04), con almacenamiento temporal en
// archivo local mientras no exista el backend FastAPI/Postgres de Producción
// (ver apps/api/app/models/rbac.py, rol PRODUCCION). Sin backend real aún, igual
// que CRM (E03): ver lib/store.ts.
const ARCHIVO = "ordenes_taller.json";

const SEMILLA: OrdenTaller[] = [
  {
    id: "ot-3001",
    pedidoId: "ped-1001",
    pedidoReferencia: "SOL-20261105-AB3K9",
    productoNombre: "Medalla circular deportiva",
    cantidad: 120,
    estado: "IMPRIMIENDO",
    impresora: "Bambu Lab A1 · #1",
    materialUsado: "PLA Dorado",
    gramosUsados: null,
    fechaEntregaEstimada: "2026-12-20",
    tiempoEstimadoHoras: 6,
    horaInicioImpresion: "2026-11-10T09:00:00.000Z",
    prioridad: null,
    creadoEn: "2026-11-10T08:00:00.000Z",
    historial: [
      { estado: "EN_COLA", fecha: "2026-11-10T08:00:00.000Z" },
      { estado: "IMPRIMIENDO", fecha: "2026-11-10T09:00:00.000Z", nota: "Asignada a impresora A1 #1." },
    ],
  },
];

export async function listarOrdenesTaller(): Promise<OrdenTaller[]> {
  return leerColeccion(ARCHIVO, SEMILLA);
}

export async function obtenerOrdenTaller(id: string): Promise<OrdenTaller | undefined> {
  const ordenes = await listarOrdenesTaller();
  return ordenes.find((o) => o.id === id);
}

export async function obtenerOrdenTallerDePedido(pedidoId: string): Promise<OrdenTaller | undefined> {
  const ordenes = await listarOrdenesTaller();
  return ordenes.find((o) => o.pedidoId === pedidoId);
}

// Cola por máquina (EN_COLA/IMPRIMIENDO de esa impresora, ordenadas según
// prioridad manual y, en su defecto, fecha de entrega más próxima).
export async function listarColaImpresora(impresora: Impresora): Promise<OrdenTaller[]> {
  const ordenes = await listarOrdenesTaller();
  return ordenes
    .filter((o) => o.impresora === impresora && (o.estado === "EN_COLA" || o.estado === "IMPRIMIENDO"))
    .sort(compararOrdenCola);
}

export async function crearOrdenTaller(datos: {
  pedidoId?: string | null;
  pedidoReferencia?: string | null;
  productoNombre: string;
  cantidad: number;
  fechaEntregaEstimada?: string | null;
  tiempoEstimadoHoras?: number | null;
}): Promise<OrdenTaller> {
  const ordenes = await listarOrdenesTaller();
  const ahora = new Date().toISOString();
  const nueva: OrdenTaller = {
    id: `ot-${Date.now()}`,
    pedidoId: datos.pedidoId ?? null,
    pedidoReferencia: datos.pedidoReferencia ?? null,
    productoNombre: datos.productoNombre,
    cantidad: datos.cantidad,
    estado: "EN_COLA",
    impresora: null,
    materialUsado: null,
    gramosUsados: null,
    fechaEntregaEstimada: datos.fechaEntregaEstimada ?? null,
    tiempoEstimadoHoras: datos.tiempoEstimadoHoras ?? null,
    horaInicioImpresion: null,
    prioridad: null,
    creadoEn: ahora,
    historial: [{ estado: "EN_COLA", fecha: ahora }],
  };
  ordenes.push(nueva);
  await escribirColeccion(ARCHIVO, ordenes);
  return nueva;
}

// RN (E04, supuesto): al pasar un pedido a EN_PRODUCCION desde /admin/pedidos, se
// crea automáticamente una orden de taller si aún no existe una para ese pedido.
// A confirmar con el negocio si la creación debe ser manual en vez de automática.
export async function crearOrdenTallerDesdePedidoSiNoExiste(pedido: Pedido): Promise<OrdenTaller | null> {
  const existente = await obtenerOrdenTallerDePedido(pedido.id);
  if (existente) return null;
  return crearOrdenTaller({
    pedidoId: pedido.id,
    pedidoReferencia: pedido.referencia,
    productoNombre: pedido.productoNombre,
    cantidad: pedido.cantidad,
  });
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
  const ordenes = await listarOrdenesTaller();
  const idx = ordenes.findIndex((o) => o.id === id);
  if (idx === -1) return undefined;
  const orden = ordenes[idx];

  if (datos.impresora !== undefined) orden.impresora = datos.impresora;
  if (datos.materialUsado !== undefined) orden.materialUsado = datos.materialUsado;
  if (datos.gramosUsados !== undefined) orden.gramosUsados = datos.gramosUsados;
  if (datos.fechaEntregaEstimada !== undefined) orden.fechaEntregaEstimada = datos.fechaEntregaEstimada;
  if (datos.tiempoEstimadoHoras !== undefined) orden.tiempoEstimadoHoras = datos.tiempoEstimadoHoras;
  if (datos.estado !== undefined && datos.estado !== orden.estado) {
    orden.estado = datos.estado;
    if (datos.estado === "IMPRIMIENDO" && !orden.horaInicioImpresion) {
      orden.horaInicioImpresion = new Date().toISOString();
    }
    orden.historial.push({ estado: datos.estado, fecha: new Date().toISOString(), nota: datos.nota || undefined });
  }

  await escribirColeccion(ARCHIVO, ordenes);
  return orden;
}

// Reordenar manualmente la cola de una impresora (botones arriba/abajo del
// panel /admin/taller/cola). Normaliza la prioridad de toda la cola visible
// de esa impresora a su orden actual y luego intercambia la orden movida con
// su vecina, para que la próxima lectura respete el nuevo orden sin importar
// la fecha de entrega.
export async function moverOrdenEnCola(
  impresora: Impresora,
  id: string,
  direccion: "arriba" | "abajo",
): Promise<OrdenTaller[] | undefined> {
  const ordenes = await listarOrdenesTaller();
  const cola = ordenes
    .filter((o) => o.impresora === impresora && (o.estado === "EN_COLA" || o.estado === "IMPRIMIENDO"))
    .sort(compararOrdenCola);

  const idx = cola.findIndex((o) => o.id === id);
  if (idx === -1) return undefined;
  const destino = direccion === "arriba" ? idx - 1 : idx + 1;
  if (destino < 0 || destino >= cola.length) return cola;

  [cola[idx], cola[destino]] = [cola[destino], cola[idx]];
  cola.forEach((orden, i) => {
    orden.prioridad = i;
  });

  await escribirColeccion(ARCHIVO, ordenes);
  return cola;
}
