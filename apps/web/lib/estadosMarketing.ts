// Tipos y constantes del módulo Marketing (E08), separados de lib/marketing.ts
// (que usa fs/node) para poder importarlos también desde componentes cliente.
// SUPUESTO: sin integración real con plataformas de anuncios ni analítica web,
// las métricas de campaña (clientes alcanzados, conversiones) se registran a
// mano por el equipo de Marketing. A confirmar con el negocio.
export const CANALES_CAMPANA = ["REDES_SOCIALES", "EMAIL", "WHATSAPP", "PRESENCIAL", "OTRO"] as const;
export type CanalCampana = (typeof CANALES_CAMPANA)[number];

export const ETIQUETAS_CANAL_CAMPANA: Record<CanalCampana, string> = {
  REDES_SOCIALES: "Redes sociales",
  EMAIL: "Email",
  WHATSAPP: "WhatsApp",
  PRESENCIAL: "Presencial",
  OTRO: "Otro",
};

export const ESTADOS_CAMPANA = ["BORRADOR", "ACTIVA", "FINALIZADA"] as const;
export type EstadoCampana = (typeof ESTADOS_CAMPANA)[number];

export const ETIQUETAS_ESTADO_CAMPANA: Record<EstadoCampana, string> = {
  BORRADOR: "Borrador",
  ACTIVA: "Activa",
  FINALIZADA: "Finalizada",
};

export type MensajeBanner = {
  id: string;
  texto: string;
  icono: string;
  activo: boolean;
  orden: number;
  creadoEn: string;
  actualizadoEn: string;
};

export type FaqItem = {
  id: string;
  pregunta: string;
  respuesta: string;
  orden: number;
  activo: boolean;
  creadoEn: string;
  actualizadoEn: string;
};

export type Campana = {
  id: string;
  nombre: string;
  canal: CanalCampana;
  estado: EstadoCampana;
  fechaInicio: string;
  fechaFin: string | null;
  clientesAlcanzados: number;
  conversiones: number;
  notas: string;
  creadoEn: string;
};
