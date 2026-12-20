// Helpers de nosotros seguros para usar desde componentes cliente: igual
// que lib/portafolioCliente.ts, no importa next/headers.
export type PaginaNosotros = {
  intro: string;
  mision: string;
  porQueImpresion3d: string;
  actualizadoEn: string;
};

export type MiembroEquipo = {
  id: string;
  nombre: string;
  cargo: string;
  descripcion: string;
  fotoUrl: string | null;
  orden: number;
  visible: boolean;
  creadoEn: string;
  actualizadoEn: string;
};

const API_PUBLIC_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export function urlFotoMiembro(fotoUrl: string): string {
  return new URL(fotoUrl, API_PUBLIC_URL).toString();
}
