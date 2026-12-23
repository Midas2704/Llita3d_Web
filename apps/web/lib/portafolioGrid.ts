// Posiciones (0-indexadas) que ocupan 2 filas de alto en el grid editorial
// de /portafolio, para que el layout luzca bien sin depender de la
// proporción real de cada foto.
const POSICIONES_GRANDES = new Set([0, 3, 4]);

export function esTrabajoGrande(indice: number): boolean {
  return POSICIONES_GRANDES.has(indice % 6);
}
