// Tipos y constantes de inventario de filamentos (E04), separados de
// lib/inventario.ts (que usa fs/node) para poder importarlos también desde
// componentes cliente.
export const MATERIALES_FILAMENTO = ["PLA", "PETG", "TPU", "ABS", "OTRO"] as const;
export type MaterialFilamento = (typeof MATERIALES_FILAMENTO)[number];

export type ItemInventario = {
  id: string;
  nombre: string;
  color: string;
  material: MaterialFilamento;
  cantidadGramos: number;
  stockMinimoGramos: number;
  actualizadoEn: string;
};
