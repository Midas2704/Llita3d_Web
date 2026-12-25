// Helpers para el grid heterogéneo del catálogo: cada fila de 3 columnas
// (desktop) tiene una card grande (2 columnas) y una normal, alternando el
// lado cada fila. Con grid-auto-flow por defecto (sin dense), este patrón de
// anchos se acomoda solo sin necesitar grid-column explícito.
export function esCardGrande(indice: number): boolean {
  const posicion = indice % 4;
  return posicion === 0 || posicion === 3;
}

export function claseGridProducto(indice: number): string {
  return esCardGrande(indice) ? "lg:col-span-2" : "";
}

// Colores de badge disponibles en la paleta Azul Tech (sin agregar tonos
// nuevos), elegidos de forma estable por categoría para que cada una
// mantenga siempre el mismo color en todo el sitio.
const COLORES_BADGE = [
  "bg-primary/15 text-primary",
  "bg-accent/20 text-accent",
  "bg-success/15 text-success",
  "bg-warning/15 text-warning",
];

export function colorBadgeCategoria(categoriaSlug: string): string {
  let hash = 0;
  for (let i = 0; i < categoriaSlug.length; i++) {
    hash = (hash * 31 + categoriaSlug.charCodeAt(i)) >>> 0;
  }
  return COLORES_BADGE[hash % COLORES_BADGE.length];
}
