// Tipos y helpers de la agenda de contenido de redes sociales
// (/admin/marketing/calendario-rrss) seguros para componentes cliente: no
// importa next/headers (lib/session.ts), mismo patrón que portafolioCliente.ts.
export type PostRRSS = {
  id: string;
  fechaProgramada: string;
  redSocial: "INSTAGRAM" | "FACEBOOK" | "TIKTOK" | "TODAS";
  texto: string;
  fotoUrl: string | null;
  estado: "BORRADOR" | "PROGRAMADO" | "PUBLICADO" | "OMITIDO";
  creadoEn: string;
  actualizadoEn: string;
};

const API_PUBLIC_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export function urlFotoPostRrss(fotoUrl: string): string {
  return new URL(fotoUrl, API_PUBLIC_URL).toString();
}

export const ETIQUETAS_RED_SOCIAL: Record<PostRRSS["redSocial"], string> = {
  INSTAGRAM: "Instagram",
  FACEBOOK: "Facebook",
  TIKTOK: "TikTok",
  TODAS: "Todas",
};

export const ETIQUETAS_ESTADO_POST_RRSS: Record<PostRRSS["estado"], string> = {
  BORRADOR: "Borrador",
  PROGRAMADO: "Programado",
  PUBLICADO: "Publicado",
  OMITIDO: "Omitido",
};
