import { leerColeccion, escribirColeccion } from "./store";
import { listarPedidos } from "./pedidos";
import {
  CATEGORIAS_GASTO,
  ETIQUETAS_CATEGORIA_GASTO,
  type CategoriaGasto,
  type FlujoCajaMes,
  type Gasto,
  type MovimientoCaja,
} from "./estadosFinanzas";

export { CATEGORIAS_GASTO, ETIQUETAS_CATEGORIA_GASTO };
export type { CategoriaGasto, FlujoCajaMes, Gasto, MovimientoCaja };

// Gastos (filamentos, insumos, servicios) del módulo Finanzas (E07), con
// almacenamiento temporal en archivo local mientras no exista el backend
// FastAPI/Postgres de Finanzas (rol FINANZAS, ver apps/api/app/models/rbac.py).
// Sin integración contable real ni emisión de DTE: ver lib/store.ts.
const ARCHIVO = "gastos.json";

const SEMILLA: Gasto[] = [
  {
    id: "gas-5001",
    categoria: "FILAMENTO",
    descripcion: "Compra de PLA Dorado (5kg)",
    monto: 45000,
    fecha: "2026-11-02T00:00:00.000Z",
    creadoEn: "2026-11-02T10:00:00.000Z",
  },
  {
    id: "gas-5002",
    categoria: "SERVICIO",
    descripcion: "Mantención impresora Bambu Lab A1 #2",
    monto: 18000,
    fecha: "2026-11-20T00:00:00.000Z",
    creadoEn: "2026-11-20T15:00:00.000Z",
  },
];

export async function listarGastos(): Promise<Gasto[]> {
  return leerColeccion(ARCHIVO, SEMILLA);
}

export async function obtenerGasto(id: string): Promise<Gasto | undefined> {
  const gastos = await listarGastos();
  return gastos.find((g) => g.id === id);
}

export async function crearGasto(datos: {
  categoria: CategoriaGasto;
  descripcion: string;
  monto: number;
  fecha: string;
}): Promise<Gasto> {
  const gastos = await listarGastos();
  const nuevo: Gasto = {
    id: `gas-${Date.now()}`,
    categoria: datos.categoria,
    descripcion: datos.descripcion,
    monto: datos.monto,
    fecha: datos.fecha,
    creadoEn: new Date().toISOString(),
  };
  gastos.push(nuevo);
  await escribirColeccion(ARCHIVO, gastos);
  return nuevo;
}

// Ingresos (E07): se derivan de los pagos ya confirmados en Pedidos (E05), no
// de una contabilidad real. Cada pedido con pago confirmado aporta un ingreso
// por el monto efectivamente pagado, en la fecha de confirmación.
export async function listarIngresos(): Promise<MovimientoCaja[]> {
  const pedidos = await listarPedidos();
  return pedidos
    .filter((p) => p.pago?.confirmadoEn)
    .map((p) => ({
      fecha: p.pago!.confirmadoEn!,
      tipo: "INGRESO" as const,
      descripcion: `${p.referencia} · ${p.productoNombre}`,
      monto: p.pago!.monto,
    }));
}

export async function listarMovimientosCaja(): Promise<MovimientoCaja[]> {
  const [ingresos, gastos] = await Promise.all([listarIngresos(), listarGastos()]);
  const movimientosGastos: MovimientoCaja[] = gastos.map((g) => ({
    fecha: g.fecha,
    tipo: "GASTO" as const,
    descripcion: `${ETIQUETAS_CATEGORIA_GASTO[g.categoria]} · ${g.descripcion}`,
    monto: g.monto,
  }));
  return [...ingresos, ...movimientosGastos].sort((a, b) => a.fecha.localeCompare(b.fecha));
}

// Flujo de caja simple: ingresos y gastos agrupados por mes (YYYY-MM).
export async function calcularFlujoCaja(): Promise<FlujoCajaMes[]> {
  const movimientos = await listarMovimientosCaja();
  const porMes = new Map<string, FlujoCajaMes>();

  for (const mov of movimientos) {
    const mes = mov.fecha.slice(0, 7);
    const actual = porMes.get(mes) ?? { mes, ingresos: 0, gastos: 0, neto: 0 };
    if (mov.tipo === "INGRESO") actual.ingresos += mov.monto;
    else actual.gastos += mov.monto;
    actual.neto = actual.ingresos - actual.gastos;
    porMes.set(mes, actual);
  }

  return [...porMes.values()].sort((a, b) => a.mes.localeCompare(b.mes));
}

function escaparCampoCsv(valor: string): string {
  if (/[",\n]/.test(valor)) return `"${valor.replace(/"/g, '""')}"`;
  return valor;
}

export async function generarCsvMovimientosCaja(): Promise<string> {
  const movimientos = await listarMovimientosCaja();
  const encabezado = ["Fecha", "Tipo", "Descripción", "Monto"].join(",");
  const filas = movimientos.map((m) =>
    [
      new Date(m.fecha).toLocaleDateString("es-CL"),
      m.tipo === "INGRESO" ? "Ingreso" : "Gasto",
      escaparCampoCsv(m.descripcion),
      String(m.monto),
    ].join(","),
  );
  return [encabezado, ...filas].join("\n");
}
