// Tipos y constantes del módulo de misiones y recompensas, separados de
// lib/misiones.ts (que hace fetch al backend) para poder importarlos
// también desde componentes cliente sin arrastrar nada de servidor.

export const TIPOS_MISION = ["ACTIVIDAD", "RRSS"] as const;
export type TipoMision = (typeof TIPOS_MISION)[number];

export const ETIQUETAS_TIPO_MISION: Record<TipoMision, string> = {
  ACTIVIDAD: "Automática (actividad)",
  RRSS: "Redes sociales (manual)",
};

export const CONDICIONES_MISION = [
  "PEDIDOS_EN_MES",
  "TOTAL_GASTADO_MES",
  "PRIMER_PEDIDO",
  "NTH_PEDIDO",
] as const;
export type CondicionMision = (typeof CONDICIONES_MISION)[number];

export const ETIQUETAS_CONDICION: Record<CondicionMision, string> = {
  PEDIDOS_EN_MES: "N° de pedidos pagados en un período",
  TOTAL_GASTADO_MES: "Monto total gastado en un período",
  PRIMER_PEDIDO: "Primer pedido pagado",
  NTH_PEDIDO: "Pedido N° X pagado",
};

export const RECOMPENSAS_MISION = ["DESCUENTO_PCT", "PUNTOS", "REGALO_TEXTO"] as const;
export type RecompensaMision = (typeof RECOMPENSAS_MISION)[number];

export const ETIQUETAS_RECOMPENSA: Record<RecompensaMision, string> = {
  DESCUENTO_PCT: "Descuento (%)",
  PUNTOS: "Puntos",
  REGALO_TEXTO: "Regalo (texto libre)",
};

export const ESTADOS_MISION_COMPLETADA = ["PENDIENTE", "APROBADA", "RECHAZADA"] as const;
export type EstadoMisionCompletada = (typeof ESTADOS_MISION_COMPLETADA)[number];

export const ETIQUETAS_ESTADO_COMPLETADA: Record<EstadoMisionCompletada, string> = {
  PENDIENTE: "En revisión",
  APROBADA: "Aprobada",
  RECHAZADA: "Rechazada",
};

export type Mision = {
  id: string;
  nombre: string;
  descripcion: string;
  tipo: TipoMision;
  activo: boolean;
  condicionTipo: CondicionMision | null;
  condicionValor: number | null;
  periodoDias: number | null;
  descripcionAccion: string | null;
  requiereUrl: boolean;
  recompensaTipo: RecompensaMision;
  recompensaValor: number | null;
  recompensaTexto: string | null;
  usosPorCliente: number;
  creadoEn: string;
};

export type MisionCompletada = {
  id: string;
  clienteId: string;
  clienteNombre: string;
  clienteEmail: string;
  misionId: string;
  misionNombre: string;
  estado: EstadoMisionCompletada;
  urlEvidencia: string | null;
  notaCliente: string | null;
  notaStaff: string | null;
  creadoEn: string;
  revisadoEn: string | null;
  recompensaAplicada: boolean;
  codigoCupon: string | null;
};

export type MisionDisponible = {
  mision: Mision;
  vecesCompletadas: number;
  puedeCompletarDeNuevo: boolean;
  progresoActual: number | null;
  tienePendiente: boolean;
  completadasSinCanjear: MisionCompletada[];
};

export function etiquetaRecompensa(mision: Mision): string {
  if (mision.recompensaTipo === "DESCUENTO_PCT") return `${mision.recompensaValor}% de descuento`;
  if (mision.recompensaTipo === "PUNTOS") return `${mision.recompensaValor} puntos`;
  return mision.recompensaTexto ?? "Regalo sorpresa";
}
