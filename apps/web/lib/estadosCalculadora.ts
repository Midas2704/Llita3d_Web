// Tipos y lógica de la calculadora de precio (/admin/calculadora), separados
// de lib/calculadora.ts (que usa next/headers) para poder importarlos también
// desde componentes cliente.
export const MATERIALES_IMPRESION = ["PLA", "PETG", "TPU", "ABS", "OTRO"] as const;
export type MaterialImpresion = (typeof MATERIALES_IMPRESION)[number];

export type ConfiguracionMaterial = { material: MaterialImpresion; precioGramoClp: number };

export type ParametrosCalculadora = {
  costoHoraMaquinaClp: number;
  costoKwhClp: number;
  potenciaMaquinaKw: number;
  overheadPct: number;
};

export type ConfiguracionCalculadora = {
  materiales: ConfiguracionMaterial[];
  parametros: ParametrosCalculadora;
};

export type ResultadoCalculo = {
  costoMaterial: number;
  costoMaquina: number;
  costoElectricidad: number;
  costoBase: number;
  precioSugerido: number;
};

// Fórmula de referencia usada por las calculadoras de costo 3D más comunes
// (guías de Prusa/Flashforge/Snapmaker y calculadoras de la comunidad maker):
// costo de material = (gramos de la pieza + gramos de soportes) × precio por
// gramo del material; costo de máquina = horas de impresión × costo hora
// máquina; costo de electricidad = horas × potencia (kW) × precio kWh; el
// precio sugerido aplica el % de overhead/ganancia sobre la suma de los tres.
export function calcularCotizacion(
  config: ConfiguracionCalculadora,
  datos: { material: MaterialImpresion; gramosPieza: number; gramosSoporte: number; horasImpresion: number },
): ResultadoCalculo {
  const precioGramo = config.materiales.find((m) => m.material === datos.material)?.precioGramoClp ?? 0;
  const gramosTotales = Math.max(0, datos.gramosPieza) + Math.max(0, datos.gramosSoporte);
  const horas = Math.max(0, datos.horasImpresion);

  const costoMaterial = gramosTotales * precioGramo;
  const costoMaquina = horas * config.parametros.costoHoraMaquinaClp;
  const costoElectricidad = horas * config.parametros.potenciaMaquinaKw * config.parametros.costoKwhClp;
  const costoBase = costoMaterial + costoMaquina + costoElectricidad;
  const precioSugerido = costoBase * (1 + config.parametros.overheadPct / 100);

  return { costoMaterial, costoMaquina, costoElectricidad, costoBase, precioSugerido };
}
