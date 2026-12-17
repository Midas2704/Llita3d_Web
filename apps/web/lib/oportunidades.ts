import { leerColeccion, escribirColeccion } from "./store";
import {
  ETAPAS_OPORTUNIDAD,
  ETIQUETAS_ETAPA,
  ETIQUETAS_ORIGEN,
  type EtapaOportunidad,
  type EventoEtapa,
  type Oportunidad,
} from "./estadosCrm";

export { ETAPAS_OPORTUNIDAD, ETIQUETAS_ETAPA, ETIQUETAS_ORIGEN };
export type { EtapaOportunidad, EventoEtapa, Oportunidad };

// Pipeline de oportunidades/cotizaciones del módulo CRM (E03), con almacenamiento
// temporal en archivo local mientras no exista el backend FastAPI/Postgres de CRM.
// SUPUESTO: en producción, cada envío del cotizador (/api/cotizar) y del formulario
// de contacto (/api/contacto) debería crear automáticamente una oportunidad aquí;
// por ahora esa integración no existe (ver apps/web/lib/submissions.ts) y la
// semilla solo ilustra el flujo con datos de ejemplo.
const ARCHIVO = "oportunidades.json";

const SEMILLA: Oportunidad[] = [
  {
    id: "opp-2001",
    titulo: "Medallas deportivas para maratón",
    clienteNombre: "Camila Rojas",
    clienteEmail: "camila@example.com",
    clienteTelefono: "+56 9 1234 5678",
    valorEstimado: 162000,
    origen: "WEB_COTIZADOR",
    etapa: "GANADA",
    creadoEn: "2026-11-05T14:20:00.000Z",
    historial: [
      { etapa: "NUEVO", fecha: "2026-11-05T14:20:00.000Z" },
      { etapa: "CONTACTADO", fecha: "2026-11-06T09:00:00.000Z" },
      { etapa: "COTIZANDO", fecha: "2026-11-06T15:00:00.000Z" },
      { etapa: "GANADA", fecha: "2026-11-07T11:30:00.000Z", nota: "Cotización aceptada, pedido SOL-20261105-AB3K9." },
    ],
  },
  {
    id: "opp-2002",
    titulo: "Llaveros NFC para evento corporativo",
    clienteNombre: "Camila Rojas",
    clienteEmail: "camila@example.com",
    clienteTelefono: "+56 9 1234 5678",
    valorEstimado: null,
    origen: "WEB_COTIZADOR",
    etapa: "COTIZANDO",
    creadoEn: "2026-12-01T10:05:00.000Z",
    historial: [
      { etapa: "NUEVO", fecha: "2026-12-01T10:05:00.000Z" },
      { etapa: "CONTACTADO", fecha: "2026-12-01T16:00:00.000Z" },
      { etapa: "COTIZANDO", fecha: "2026-12-02T09:00:00.000Z" },
    ],
  },
  {
    id: "opp-2003",
    titulo: "Consulta por figuras personalizadas",
    clienteNombre: "Jorge Soto",
    clienteEmail: "jorge.soto@example.com",
    clienteTelefono: "+56 9 8765 4321",
    valorEstimado: 50000,
    origen: "WEB_CONTACTO",
    etapa: "NUEVO",
    creadoEn: "2026-12-14T18:40:00.000Z",
    historial: [{ etapa: "NUEVO", fecha: "2026-12-14T18:40:00.000Z" }],
  },
  {
    id: "opp-2004",
    titulo: "Piezas de repuesto para taller mecánico",
    clienteNombre: "Taller Rápido Ltda.",
    clienteEmail: "contacto@tallerrapido.cl",
    clienteTelefono: "+56 2 2345 6789",
    valorEstimado: 30000,
    origen: "MANUAL",
    etapa: "PERDIDA",
    creadoEn: "2026-11-20T12:00:00.000Z",
    historial: [
      { etapa: "NUEVO", fecha: "2026-11-20T12:00:00.000Z" },
      { etapa: "CONTACTADO", fecha: "2026-11-21T09:00:00.000Z" },
      { etapa: "PERDIDA", fecha: "2026-11-25T10:00:00.000Z", nota: "El cliente encontró una opción más económica." },
    ],
  },
];

export async function listarOportunidades(): Promise<Oportunidad[]> {
  return leerColeccion(ARCHIVO, SEMILLA);
}

export async function obtenerOportunidad(id: string): Promise<Oportunidad | undefined> {
  const oportunidades = await listarOportunidades();
  return oportunidades.find((o) => o.id === id);
}

export async function listarOportunidadesDeCliente(email: string): Promise<Oportunidad[]> {
  const oportunidades = await listarOportunidades();
  return oportunidades
    .filter((o) => o.clienteEmail.toLowerCase() === email.toLowerCase())
    .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));
}

export async function crearOportunidad(datos: {
  titulo: string;
  clienteNombre: string;
  clienteEmail: string;
  clienteTelefono: string;
  valorEstimado?: number | null;
}): Promise<Oportunidad> {
  const oportunidades = await listarOportunidades();
  const ahora = new Date().toISOString();
  const nueva: Oportunidad = {
    id: `opp-${Date.now()}`,
    titulo: datos.titulo,
    clienteNombre: datos.clienteNombre,
    clienteEmail: datos.clienteEmail,
    clienteTelefono: datos.clienteTelefono,
    valorEstimado: datos.valorEstimado ?? null,
    origen: "MANUAL",
    etapa: "NUEVO",
    creadoEn: ahora,
    historial: [{ etapa: "NUEVO", fecha: ahora }],
  };
  oportunidades.push(nueva);
  await escribirColeccion(ARCHIVO, oportunidades);
  return nueva;
}

export async function moverEtapaOportunidad(
  id: string,
  etapa: EtapaOportunidad,
  nota?: string,
  valorEstimado?: number | null,
): Promise<Oportunidad | undefined> {
  const oportunidades = await listarOportunidades();
  const idx = oportunidades.findIndex((o) => o.id === id);
  if (idx === -1) return undefined;
  const oportunidad = oportunidades[idx];
  oportunidad.etapa = etapa;
  if (valorEstimado !== undefined) oportunidad.valorEstimado = valorEstimado;
  oportunidad.historial.push({ etapa, fecha: new Date().toISOString(), nota: nota || undefined });
  await escribirColeccion(ARCHIVO, oportunidades);
  return oportunidad;
}
