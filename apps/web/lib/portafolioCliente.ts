// Helpers de portafolio seguros para usar desde componentes cliente: a
// diferencia de lib/portafolio.ts, este archivo no importa next/headers
// (lib/session.ts), así que no rompe el bundle del navegador.
export type TrabajoPortafolio = {
  id: string;
  titulo: string;
  descripcion: string;
  categoria: string;
  imagenUrl: string;
  fotoReferenciaUrl: string | null;
  orden: number;
  visible: boolean;
  creadoEn: string;
  actualizadoEn: string;
};

const API_PUBLIC_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export function urlImagenPortafolio(imagenUrl: string): string {
  return new URL(imagenUrl, API_PUBLIC_URL).toString();
}
