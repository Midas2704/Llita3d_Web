// Tipos y constantes del módulo Finanzas (E07), separados de lib/finanzas.ts
// (que usa fs/node) para poder importarlos también desde componentes cliente.
// SUPUESTO: sin RUT/razón social ni integración contable real todavía, el
// registro de gastos es manual y los ingresos se derivan de los pagos
// confirmados en Pedidos (E05). Sin emisión de DTE.
export const CATEGORIAS_GASTO = ["FILAMENTO", "INSUMO", "SERVICIO", "OTRO"] as const;
export type CategoriaGasto = (typeof CATEGORIAS_GASTO)[number];

export const ETIQUETAS_CATEGORIA_GASTO: Record<CategoriaGasto, string> = {
  FILAMENTO: "Filamento",
  INSUMO: "Insumo",
  SERVICIO: "Servicio",
  OTRO: "Otro",
};

export type Gasto = {
  id: string;
  categoria: CategoriaGasto;
  descripcion: string;
  monto: number;
  fecha: string;
  creadoEn: string;
};

export type MovimientoCaja = {
  fecha: string;
  tipo: "INGRESO" | "GASTO";
  descripcion: string;
  monto: number;
};

export type FlujoCajaMes = {
  mes: string;
  ingresos: number;
  gastos: number;
  neto: number;
};
