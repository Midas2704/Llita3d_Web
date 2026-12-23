// Helpers de UGC seguros para usar desde componentes cliente: a diferencia
// de lib/ugc.ts, este archivo no importa next/headers (lib/session.ts), así
// que no rompe el bundle del navegador.
export type FotoCliente = {
  id: string;
  clienteId: string;
  clienteNombre?: string | null;
  pedidoId: string | null;
  fotoUrl: string;
  descripcion: string;
  visible: boolean;
  creadoEn: string;
};

const API_PUBLIC_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export function urlImagenUgc(fotoUrl: string): string {
  return new URL(fotoUrl, API_PUBLIC_URL).toString();
}
