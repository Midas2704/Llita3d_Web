// Separa un texto con saltos de línea en párrafos (línea en blanco = nuevo
// párrafo) y, dentro de cada párrafo, en sus líneas individuales (salto de
// línea simple = <br/>, no un párrafo nuevo). Usado por TextoFormateado.tsx
// para no aplicar el mismo espacio grande a un salto de línea que a un
// párrafo independiente.
export function aParrafos(texto: string): string[][] {
  return texto
    .split(/\n{2,}/)
    .map((parrafo) => parrafo.trim())
    .filter(Boolean)
    .map((parrafo) => parrafo.split("\n"));
}
