// Helper compartido por catálogo, tienda y portafolio para elegir los
// productos/trabajos de "También te puede interesar": prioriza los de la
// misma categoría y completa con el resto hasta `cantidad`, excluyendo
// siempre el ítem actual.
export function elegirRelacionados<T>(
  items: T[],
  actual: T,
  obtenerId: (item: T) => string,
  obtenerCategoria: (item: T) => string,
  cantidad = 4,
): T[] {
  const idActual = obtenerId(actual);
  const otros = items.filter((item) => obtenerId(item) !== idActual);
  const categoriaActual = obtenerCategoria(actual);
  const mismaCategoria = otros.filter((item) => obtenerCategoria(item) === categoriaActual);
  const resto = otros.filter((item) => obtenerCategoria(item) !== categoriaActual);
  return [...mismaCategoria, ...resto].slice(0, cantidad);
}
