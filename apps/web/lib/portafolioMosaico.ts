// Clases de posición para el mosaico de "Trabajos recientes" del home (máx.
// 6 trabajos, 2 bloques de 3): cada bloque tiene una foto grande (2/3 del
// ancho) y dos apiladas a su lado, alternando el lado cada bloque. Las
// clases están escritas en texto completo (no interpoladas) para que
// Tailwind las detecte al escanear el código fuente.
const CLASES: Record<number, string> = {
  // Bloque 0 (grande a la izquierda).
  0: "sm:col-start-1 sm:col-span-2 sm:row-start-1 sm:row-span-2",
  1: "sm:col-start-3 sm:row-start-1",
  2: "sm:col-start-3 sm:row-start-2",
  // Bloque 1 (grande a la derecha).
  3: "sm:col-start-2 sm:col-span-2 sm:row-start-3 sm:row-span-2",
  4: "sm:col-start-1 sm:row-start-3",
  5: "sm:col-start-1 sm:row-start-4",
};

export function claseMosaico(indice: number): string {
  return CLASES[indice] ?? "";
}
