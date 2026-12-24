// Tipos de las tarifas dinámicas (recargo por plazo corto, carga de la
// semana o fecha festiva), seguros para usar desde componentes cliente. Ver
// apps/api/app/models/tarifas.py::TarifaDinamica (dominio COM).
export type TipoTarifaDinamica = "PLAZO_ENTREGA" | "CAPACIDAD_SEMANA" | "FECHA_FESTIVA";

export type TarifaDinamica = {
  id: string;
  nombre: string;
  tipo: TipoTarifaDinamica;
  activo: boolean;
  recargoPct: number;
  diasMaximo: number | null;
  piezasMinimo: number | null;
  fechaInicio: string | null;
  fechaFin: string | null;
  aplicaATienda: boolean;
  aplicaACotizador: boolean;
  creadaEn: string;
  actualizadaEn: string;
};

export type NuevaTarifaDinamica = {
  nombre: string;
  tipo: TipoTarifaDinamica;
  activo: boolean;
  recargoPct: number;
  diasMaximo: number | null;
  piezasMinimo: number | null;
  fechaInicio: string | null;
  fechaFin: string | null;
  aplicaATienda: boolean;
  aplicaACotizador: boolean;
};

export type RazonRecargo = { nombre: string; recargoPct: number };

export type RecargoCalculado = {
  recargoPct: number;
  razon: string | null;
  razones: RazonRecargo[];
};

export const ETIQUETAS_TIPO_TARIFA_DINAMICA: Record<TipoTarifaDinamica, string> = {
  PLAZO_ENTREGA: "Plazo corto (último minuto)",
  CAPACIDAD_SEMANA: "Carga de la semana",
  FECHA_FESTIVA: "Fecha festiva",
};
