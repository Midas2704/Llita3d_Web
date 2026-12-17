// Tipos y constantes del módulo CRM (E03), separados de lib/oportunidades.ts y
// lib/notasInternas.ts (que usan fs/node) para poder importarlos también desde
// componentes cliente sin arrastrar el almacenamiento de archivos al bundle.

// SUPUESTO: etapas del pipeline de oportunidades/cotizaciones a confirmar con el
// negocio. GANADA/PERDIDA son estados terminales.
export const ETAPAS_OPORTUNIDAD = [
  "NUEVO",
  "CONTACTADO",
  "COTIZANDO",
  "GANADA",
  "PERDIDA",
] as const;

export type EtapaOportunidad = (typeof ETAPAS_OPORTUNIDAD)[number];

export const ETIQUETAS_ETAPA: Record<EtapaOportunidad, string> = {
  NUEVO: "Nuevo lead",
  CONTACTADO: "Contactado",
  COTIZANDO: "Cotizando",
  GANADA: "Ganada",
  PERDIDA: "Perdida",
};

export const ORIGENES_OPORTUNIDAD = ["WEB_COTIZADOR", "WEB_CONTACTO", "MANUAL"] as const;
export type OrigenOportunidad = (typeof ORIGENES_OPORTUNIDAD)[number];

export const ETIQUETAS_ORIGEN: Record<OrigenOportunidad, string> = {
  WEB_COTIZADOR: "Cotizador web",
  WEB_CONTACTO: "Formulario de contacto",
  MANUAL: "Ingreso manual",
};

export type EventoEtapa = {
  etapa: EtapaOportunidad;
  fecha: string;
  nota?: string;
};

export type Oportunidad = {
  id: string;
  titulo: string;
  clienteNombre: string;
  clienteEmail: string;
  clienteTelefono: string;
  valorEstimado: number | null;
  origen: OrigenOportunidad;
  etapa: EtapaOportunidad;
  creadoEn: string;
  historial: EventoEtapa[];
};

export type NotaInterna = {
  id: string;
  clienteId: string;
  autor: string;
  texto: string;
  creadoEn: string;
};
