// Helpers de submissions/mockup seguros para usar desde componentes cliente:
// a diferencia de lib/submissions.ts, este archivo no importa next/headers
// (lib/session.ts), así que no rompe el bundle del navegador.
export type EstadoMockup = "ESPERANDO_APROBACION_MOCKUP" | "MOCKUP_APROBADO" | "MOCKUP_RECHAZADO";

export type MockupPublico = {
  referencia: string;
  mockupUrl: string;
  mockupEstado: EstadoMockup;
  mockupComentario: string | null;
  productoNombre: string | null;
};

const API_PUBLIC_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export function urlImagenMockup(mockupUrl: string): string {
  return new URL(mockupUrl, API_PUBLIC_URL).toString();
}
