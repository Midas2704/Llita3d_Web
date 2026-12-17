import { listarPedidos } from "./pedidos";
import { listarIngresos } from "./finanzas";
import { listarClientes } from "./clientes";

// Reportes de Business Intelligence (E08), construidos sobre los datos ya
// existentes de Pedidos (E02/E05) y Finanzas (E07). Sin almacenamiento propio:
// se calculan en caliente a partir de esas colecciones.

export type SerieMensual = { mes: string; valor: number };

function agruparPorMes(fechas: string[]): SerieMensual[] {
  const porMes = new Map<string, number>();
  for (const fecha of fechas) {
    const mes = fecha.slice(0, 7);
    porMes.set(mes, (porMes.get(mes) ?? 0) + 1);
  }
  return [...porMes.entries()].map(([mes, valor]) => ({ mes, valor })).sort((a, b) => a.mes.localeCompare(b.mes));
}

export async function pedidosPorMes(): Promise<SerieMensual[]> {
  const pedidos = await listarPedidos();
  return agruparPorMes(pedidos.map((p) => p.creadoEn));
}

export async function ingresosPorMes(): Promise<SerieMensual[]> {
  const ingresos = await listarIngresos();
  const porMes = new Map<string, number>();
  for (const ingreso of ingresos) {
    const mes = ingreso.fecha.slice(0, 7);
    porMes.set(mes, (porMes.get(mes) ?? 0) + ingreso.monto);
  }
  return [...porMes.entries()].map(([mes, valor]) => ({ mes, valor })).sort((a, b) => a.mes.localeCompare(b.mes));
}

export type ProductoSolicitado = { producto: string; pedidos: number; unidades: number };

export async function productosMasSolicitados(): Promise<ProductoSolicitado[]> {
  const pedidos = await listarPedidos();
  const porProducto = new Map<string, ProductoSolicitado>();
  for (const p of pedidos) {
    const actual = porProducto.get(p.productoNombre) ?? {
      producto: p.productoNombre,
      pedidos: 0,
      unidades: 0,
    };
    actual.pedidos += 1;
    actual.unidades += p.cantidad;
    porProducto.set(p.productoNombre, actual);
  }
  return [...porProducto.values()].sort((a, b) => b.pedidos - a.pedidos);
}

export type EstadoClientes = { nuevos: number; recurrentes: number };

// Cliente "recurrente": tiene más de un pedido registrado. El resto son "nuevos".
export async function clientesNuevosVsRecurrentes(): Promise<EstadoClientes> {
  const [clientes, pedidos] = await Promise.all([listarClientes(), listarPedidos()]);
  const pedidosPorCliente = new Map<string, number>();
  for (const p of pedidos) {
    const email = p.clienteEmail.toLowerCase();
    pedidosPorCliente.set(email, (pedidosPorCliente.get(email) ?? 0) + 1);
  }

  let nuevos = 0;
  let recurrentes = 0;
  for (const cliente of clientes) {
    const total = pedidosPorCliente.get(cliente.email.toLowerCase()) ?? 0;
    if (total > 1) recurrentes += 1;
    else nuevos += 1;
  }
  return { nuevos, recurrentes };
}
