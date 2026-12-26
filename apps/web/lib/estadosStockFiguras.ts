// Tipos y constantes de stock de figuras/piezas físicas (dominio INV),
// separados de lib/stockFiguras.ts (que usa cookies de servidor) para poder
// importarlos también desde componentes cliente.
export const TIPOS_MOVIMIENTO_STOCK_FIGURA = ["ENTRADA", "SALIDA", "AJUSTE", "DANO"] as const;
export type TipoMovimientoStockFigura = (typeof TIPOS_MOVIMIENTO_STOCK_FIGURA)[number];

export const UMBRAL_STOCK_BAJO_DEFAULT = 3;

export type StockFigura = {
  id: string;
  nombre: string;
  descripcion: string;
  categoria: string;
  material: string;
  color: string;
  cantidadDisponible: number;
  cantidadEnProceso: number;
  cantidadDanada: number;
  costoUnitario: number | null;
  fotoUrl: string | null;
  notas: string;
  activo: boolean;
  creadoEn: string;
  actualizadoEn: string;
};

export type MovimientoStockFigura = {
  id: string;
  tipo: TipoMovimientoStockFigura;
  cantidad: number;
  motivo: string;
  pedidoId: string | null;
  creadoEn: string;
};

export function stockFiguraBajo(figura: StockFigura, umbral = UMBRAL_STOCK_BAJO_DEFAULT): boolean {
  return figura.cantidadDisponible < umbral;
}

const API_PUBLIC_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export function urlFotoStockFigura(fotoUrl: string | null): string {
  if (!fotoUrl) return "";
  return new URL(fotoUrl, API_PUBLIC_URL).toString();
}
