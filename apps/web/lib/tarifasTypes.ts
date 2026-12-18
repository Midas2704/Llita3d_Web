// Tipos del tarifario base, seguros para usar desde componentes cliente: no
// importa next/headers (lib/session.ts), así que no rompe el bundle del
// navegador. Ver apps/api/app/models/tarifas.py (dominio COM).
export type TarifaBase = {
  id: string;
  categoria: string;
  descripcion: string;
  precioMin: number;
  precioMax: number;
  cantidadMin: number | null;
  cantidadMax: number | null;
  unidad: string;
  condicion: string;
  activa: boolean;
  orden: number;
  creadaEn: string;
  actualizadaEn: string;
};

export type NuevaTarifaBase = {
  categoria: string;
  descripcion: string;
  precioMin: number;
  precioMax: number;
  cantidadMin: number | null;
  cantidadMax: number | null;
  unidad: string;
  condicion: string;
  activa: boolean;
};
