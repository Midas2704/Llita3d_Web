import { apiFetch, ApiError } from "./apiClient";

// Generador de modelo 3D con Tripo en /cotizar (imagen de referencia o
// prompt de texto). Proxy delgado hacia apps/api: la API key de Tripo vive
// solo ahí (app/services/tripo.py), nunca en el bundle del navegador.
// Mismo patrón que lib/iaDiseno.ts.

export type EstadoTripo = { disponible: boolean; intentosRestantes: number };
export type ModeloTripo = {
  taskId: string;
  modelUrl: string;
  thumbnailUrl: string | null;
  intentosRestantes: number;
};

export class TripoError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function reenviar<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof ApiError) throw new TripoError(error.status, error.message);
    throw new TripoError(502, "No pudimos conectar con el generador de modelos 3D.");
  }
}

export function estadoTripo(): Promise<EstadoTripo> {
  return reenviar(() => apiFetch<EstadoTripo>("/tripo/estado"));
}

export function generarModeloDesdeImagen(imagenBase64: string): Promise<ModeloTripo> {
  return reenviar(() =>
    apiFetch<ModeloTripo>("/tripo/generar-desde-imagen", { method: "POST", body: { imagenBase64 } }),
  );
}

export function generarModeloDesdeTexto(prompt: string): Promise<ModeloTripo> {
  return reenviar(() =>
    apiFetch<ModeloTripo>("/tripo/generar-desde-texto", { method: "POST", body: { prompt } }),
  );
}
