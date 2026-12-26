import { REGIONES_CHILE, type RegionGeo } from "./chileMapaRegiones";
import type { TarifaEnvio } from "@/lib/tarifasEnvio";

// Alias conocidos por región (sin tildes, minúscula) para hacer calzar el
// texto libre de TarifaEnvio.region (ver apps/api/app/models/logistica.py)
// contra las 16 regiones del mapa. TarifaEnvio.region también puede ser una
// comuna específica (Ej: "Providencia"): si no calza con ningún alias de
// región, se trata como cobertura a nivel de comuna (no se resuelve a su
// región, ver tabla accesible debajo del mapa).
const ALIAS_POR_REGION: Record<string, string[]> = {
  "15": ["arica", "parinacota", "arica y parinacota"],
  "01": ["tarapaca"],
  "02": ["antofagasta"],
  "03": ["atacama"],
  "04": ["coquimbo"],
  "05": ["valparaiso"],
  "13": ["metropolitana", "rm", "region metropolitana", "santiago"],
  "06": ["ohiggins", "o higgins", "libertador bernardo ohiggins", "sexta region"],
  "07": ["maule"],
  "16": ["nuble"],
  "08": ["biobio", "bio bio", "bio-bio"],
  "09": ["araucania", "la araucania"],
  "14": ["los rios"],
  "10": ["los lagos"],
  "11": ["aysen", "ibañez del campo", "ibanez del campo", "general carlos ibanez"],
  "12": ["magallanes", "antartica", "antartica chilena"],
};

function normalizarTexto(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, " ")
    .replace(/región|region/g, "")
    .replace(/\bde\b|\bdel\b/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function encontrarRegionPorNombre(texto: string): RegionGeo | undefined {
  const normalizado = normalizarTexto(texto);
  if (!normalizado) return undefined;
  for (const region of REGIONES_CHILE) {
    const alias = ALIAS_POR_REGION[region.codigo] ?? [];
    if (alias.some((a) => normalizado === a || normalizado.includes(a))) return region;
    if (normalizado === normalizarTexto(region.nombre)) return region;
  }
  return undefined;
}

export type TiempoEstimado = { minDias: number; maxDias: number };

const ORDEN_NORTE_SUR = REGIONES_CHILE.map((r) => r.codigo);
const INDICE_RM = ORDEN_NORTE_SUR.indexOf("13");

/**
 * Estimación referencial de días hábiles de entrega según la distancia de
 * la región al centro de operaciones (Región Metropolitana). No hay un dato
 * real de tiempo de envío en el backend (TarifaEnvio solo guarda precio), así
 * que esto es una banda aproximada por cercanía, no un SLA comprometido.
 */
export function estimarTiempoEntrega(codigoRegion: string): TiempoEstimado {
  const indice = ORDEN_NORTE_SUR.indexOf(codigoRegion);
  if (indice === -1) return { minDias: 3, maxDias: 7 };
  const distancia = Math.abs(indice - INDICE_RM);
  if (distancia === 0) return { minDias: 1, maxDias: 2 };
  if (distancia <= 2) return { minDias: 2, maxDias: 3 };
  if (distancia <= 5) return { minDias: 3, maxDias: 5 };
  return { minDias: 5, maxDias: 7 };
}

export type CoberturaRegion = {
  region: RegionGeo;
  cubierta: boolean;
  precioDesde: number | null;
  tiempoEstimado: TiempoEstimado;
  tarifasRegion: TarifaEnvio[];
};

export type CoberturaComuna = {
  texto: string;
  precio: number;
  tarifa: TarifaEnvio;
};

export type Cobertura = {
  porRegion: CoberturaRegion[];
  comunasSinResolver: CoberturaComuna[];
};

export function construirCobertura(tarifas: TarifaEnvio[]): Cobertura {
  const tarifasPorRegion = new Map<string, TarifaEnvio[]>();
  const comunasSinResolver: CoberturaComuna[] = [];

  for (const tarifa of tarifas) {
    const region = encontrarRegionPorNombre(tarifa.region);
    if (region) {
      const lista = tarifasPorRegion.get(region.codigo) ?? [];
      lista.push(tarifa);
      tarifasPorRegion.set(region.codigo, lista);
    } else {
      comunasSinResolver.push({ texto: tarifa.region, precio: tarifa.precio, tarifa });
    }
  }

  const porRegion: CoberturaRegion[] = REGIONES_CHILE.map((region) => {
    const tarifasRegion = tarifasPorRegion.get(region.codigo) ?? [];
    const precios = tarifasRegion.map((t) => t.precio);
    return {
      region,
      cubierta: tarifasRegion.length > 0,
      precioDesde: precios.length > 0 ? Math.min(...precios) : null,
      tiempoEstimado: estimarTiempoEntrega(region.codigo),
      tarifasRegion,
    };
  });

  return { porRegion, comunasSinResolver };
}
