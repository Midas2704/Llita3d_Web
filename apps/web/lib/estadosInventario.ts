// Tipos y constantes de inventario de filamentos (E04), separados de
// lib/inventario.ts (que usa fs/node) para poder importarlos también desde
// componentes cliente.
export const MATERIALES_FILAMENTO = ["PLA", "PETG", "TPU", "ABS", "OTRO"] as const;
export type MaterialFilamento = (typeof MATERIALES_FILAMENTO)[number];

export type ItemInventario = {
  id: string;
  nombre: string;
  color: string;
  // Color aproximado en hexadecimal, solo para la vista de paleta (galería de
  // colores disponibles). Supuesto: el color real de la bobina puede variar
  // levemente según el lote del fabricante.
  colorHex: string;
  marca: string;
  material: MaterialFilamento;
  cantidadGramos: number;
  stockMinimoGramos: number;
  actualizadoEn: string;
};
