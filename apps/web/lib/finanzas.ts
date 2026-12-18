import { apiFetch } from "./apiClient";
import { obtenerTokenStaff } from "./session";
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

// Gastos (filamentos, insumos, servicios) e ingresos (derivados de pagos
// confirmados en Pedidos) del módulo Finanzas (E07), dominio FIN. Antes en
// archivo local, ahora en Postgres (ver apps/api/app/models/finanzas.py y
// apps/api/app/api/v1/finanzas.py, que calcula ingresos/flujo de caja del
// lado del backend). Solo staff con rol SUPERADMIN/COMERCIAL/FINANZAS.

export async function listarGastos(): Promise<Gasto[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  return apiFetch<Gasto[]>("/finanzas/gastos", { token });
}

export async function crearGasto(datos: {
  categoria: CategoriaGasto;
  descripcion: string;
  monto: number;
  fecha: string;
}): Promise<Gasto | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<Gasto>("/finanzas/gastos", { method: "POST", token, body: datos });
}

export async function listarIngresos(): Promise<MovimientoCaja[]> {
  const movimientos = await listarMovimientosCaja();
  return movimientos.filter((m) => m.tipo === "INGRESO");
}

export async function listarMovimientosCaja(): Promise<MovimientoCaja[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  return apiFetch<MovimientoCaja[]>("/finanzas/movimientos", { token });
}

export async function calcularFlujoCaja(): Promise<FlujoCajaMes[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  return apiFetch<FlujoCajaMes[]>("/finanzas/flujo-caja", { token });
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
