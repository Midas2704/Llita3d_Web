import { leerColeccion, escribirColeccion } from "./store";
import type { NotaInterna } from "./estadosCrm";

export type { NotaInterna };

// Notas internas sobre clientes (módulo CRM, E03): visibles solo para staff
// (SUPERADMIN/COMERCIAL/CRM), nunca para el cliente en /mi-cuenta.
// Almacenamiento temporal en archivo local mientras no exista el backend real.
const ARCHIVO = "notas-internas.json";

const SEMILLA: NotaInterna[] = [
  {
    id: "nota-1",
    clienteId: "cli-demo-1",
    autor: "Equipo Comercial",
    texto: "Cliente frecuente, prefiere coordinar por WhatsApp antes de confirmar pedidos grandes.",
    creadoEn: "2026-11-06T10:00:00.000Z",
  },
];

export async function listarNotas(): Promise<NotaInterna[]> {
  return leerColeccion(ARCHIVO, SEMILLA);
}

export async function listarNotasDeCliente(clienteId: string): Promise<NotaInterna[]> {
  const notas = await listarNotas();
  return notas
    .filter((n) => n.clienteId === clienteId)
    .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));
}

export async function crearNota(datos: {
  clienteId: string;
  autor: string;
  texto: string;
}): Promise<NotaInterna> {
  const notas = await listarNotas();
  const nueva: NotaInterna = {
    id: `nota-${Date.now()}`,
    clienteId: datos.clienteId,
    autor: datos.autor,
    texto: datos.texto,
    creadoEn: new Date().toISOString(),
  };
  notas.push(nueva);
  await escribirColeccion(ARCHIVO, notas);
  return nueva;
}
