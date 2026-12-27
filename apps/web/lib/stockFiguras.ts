import { apiFetch, apiFetchForm, ApiError } from "./apiClient";
import { obtenerTokenStaff } from "./session";
import {
  TIPOS_MOVIMIENTO_STOCK_FIGURA,
  UMBRAL_STOCK_BAJO_DEFAULT,
  urlFotoStockFigura,
  stockFiguraBajo,
  type MovimientoStockFigura,
  type StockFigura,
  type TipoMovimientoStockFigura,
} from "./estadosStockFiguras";

export { TIPOS_MOVIMIENTO_STOCK_FIGURA, UMBRAL_STOCK_BAJO_DEFAULT, urlFotoStockFigura, stockFiguraBajo };
export type { MovimientoStockFigura, StockFigura, TipoMovimientoStockFigura };

export async function listarStockFiguras(): Promise<StockFigura[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  try {
    return await apiFetch<StockFigura[]>("/stock-figuras", { token });
  } catch {
    return [];
  }
}

export async function listarAlertasStockFiguras(): Promise<StockFigura[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  return apiFetch<StockFigura[]>("/stock-figuras/alertas", { token });
}

export async function obtenerStockFigura(id: string): Promise<StockFigura | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  try {
    return await apiFetch<StockFigura>(`/stock-figuras/${encodeURIComponent(id)}`, { token });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}

export async function listarMovimientosStockFigura(id: string): Promise<MovimientoStockFigura[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  return apiFetch<MovimientoStockFigura[]>(`/stock-figuras/${encodeURIComponent(id)}/movimientos`, {
    token,
  });
}

export async function crearStockFigura(datos: {
  nombre: string;
  descripcion?: string;
  categoria?: string;
  material?: string;
  color?: string;
  cantidadDisponible?: number;
  cantidadEnProceso?: number;
  cantidadDanada?: number;
  costoUnitario?: number | null;
  notas?: string;
}): Promise<StockFigura | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<StockFigura>("/stock-figuras", { method: "POST", token, body: datos });
}

export async function actualizarStockFigura(
  id: string,
  datos: Partial<
    Pick<StockFigura, "nombre" | "descripcion" | "categoria" | "material" | "color" | "notas" | "activo">
  > & { costoUnitario?: number | null },
): Promise<StockFigura | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<StockFigura>(`/stock-figuras/${encodeURIComponent(id)}`, {
    method: "PUT",
    token,
    body: datos,
  });
}

export async function eliminarStockFigura(id: string): Promise<boolean> {
  const token = await obtenerTokenStaff();
  if (!token) return false;
  await apiFetch<void>(`/stock-figuras/${encodeURIComponent(id)}`, { method: "DELETE", token });
  return true;
}

export async function registrarMovimientoStockFigura(
  id: string,
  datos: { tipo: TipoMovimientoStockFigura; cantidad: number; motivo?: string; pedidoId?: string | null },
): Promise<StockFigura | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<StockFigura>(`/stock-figuras/${encodeURIComponent(id)}/movimiento`, {
    method: "POST",
    token,
    body: datos,
  });
}

export async function subirFotoStockFigura(
  id: string,
  formData: FormData,
): Promise<StockFigura | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetchForm<StockFigura>(`/stock-figuras/${encodeURIComponent(id)}/foto`, formData, {
    method: "POST",
    token,
  });
}
