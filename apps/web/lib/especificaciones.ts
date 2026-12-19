// Convierte el textarea de especificaciones/personalización/colores del
// panel admin (una entrada por línea) a un arreglo. Antes se separaba por
// coma, lo que partía valores con decimales en coma (ej. "Grosor 0,5 cm" se
// guardaba como "Grosor 0" y "5 cm"). El salto de línea no choca con
// ningún carácter que pueda aparecer dentro de una especificación, incluidos
// decimales con coma o con punto.
export function aLista(texto: string): string[] {
  return texto
    .split("\n")
    .map((t) => t.trim())
    .filter(Boolean);
}

export function aTexto(lista: string[]): string {
  return lista.join("\n");
}
