import { leerColeccion, escribirColeccion } from "./store";
import {
  CANALES_CAMPANA,
  ESTADOS_CAMPANA,
  ETIQUETAS_CANAL_CAMPANA,
  ETIQUETAS_ESTADO_CAMPANA,
  type Campana,
  type CanalCampana,
  type EstadoCampana,
} from "./estadosMarketing";

export { CANALES_CAMPANA, ESTADOS_CAMPANA, ETIQUETAS_CANAL_CAMPANA, ETIQUETAS_ESTADO_CAMPANA };
export type { Campana, CanalCampana, EstadoCampana };

// Campañas de marketing (E08), con almacenamiento temporal en archivo local
// mientras no exista el backend FastAPI/Postgres de Marketing (rol MARKETING,
// ver apps/api/app/models/rbac.py). Sin integración real con plataformas de
// anuncios: las métricas se registran a mano.
const ARCHIVO = "campanas.json";

const SEMILLA: Campana[] = [
  {
    id: "mkt-7001",
    nombre: "Lanzamiento medallas deportivas",
    canal: "REDES_SOCIALES",
    estado: "FINALIZADA",
    fechaInicio: "2026-10-01T00:00:00.000Z",
    fechaFin: "2026-10-31T00:00:00.000Z",
    clientesAlcanzados: 1800,
    conversiones: 12,
    notas: "Campaña en Instagram enfocada en clubes deportivos locales.",
    creadoEn: "2026-09-28T10:00:00.000Z",
  },
  {
    id: "mkt-7002",
    nombre: "Recordatorio navideño",
    canal: "WHATSAPP",
    estado: "ACTIVA",
    fechaInicio: "2026-12-05T00:00:00.000Z",
    fechaFin: "2026-12-24T00:00:00.000Z",
    clientesAlcanzados: 340,
    conversiones: 5,
    notas: "Envío a clientes que cotizaron en los últimos 3 meses.",
    creadoEn: "2026-12-04T09:00:00.000Z",
  },
];

export async function listarCampanas(): Promise<Campana[]> {
  return leerColeccion(ARCHIVO, SEMILLA);
}

export async function obtenerCampana(id: string): Promise<Campana | undefined> {
  const campanas = await listarCampanas();
  return campanas.find((c) => c.id === id);
}

export async function crearCampana(datos: {
  nombre: string;
  canal: CanalCampana;
  fechaInicio: string;
  fechaFin: string | null;
  notas?: string;
}): Promise<Campana> {
  const campanas = await listarCampanas();
  const nueva: Campana = {
    id: `mkt-${Date.now()}`,
    nombre: datos.nombre,
    canal: datos.canal,
    estado: "BORRADOR",
    fechaInicio: datos.fechaInicio,
    fechaFin: datos.fechaFin,
    clientesAlcanzados: 0,
    conversiones: 0,
    notas: datos.notas ?? "",
    creadoEn: new Date().toISOString(),
  };
  campanas.push(nueva);
  await escribirColeccion(ARCHIVO, campanas);
  return nueva;
}

export async function actualizarCampana(
  id: string,
  datos: Partial<{
    estado: EstadoCampana;
    clientesAlcanzados: number;
    conversiones: number;
    notas: string;
  }>,
): Promise<Campana | undefined> {
  const campanas = await listarCampanas();
  const idx = campanas.findIndex((c) => c.id === id);
  if (idx === -1) return undefined;
  campanas[idx] = { ...campanas[idx], ...datos };
  await escribirColeccion(ARCHIVO, campanas);
  return campanas[idx];
}
