import { apiFetch, ApiError } from "./apiClient";

// Generador de diseño con IA en /cotizar (dos caminos opcionales: "crear
// desde cero" y "ya tengo imagen"). Proxy delgado hacia apps/api: los
// prompts del sistema viven solo ahí (app/services/openai_imagenes.py),
// nunca en el bundle del navegador. Mismo patrón que lib/submissions.ts.

export type EstadoIADiseno = { disponible: boolean; intentosRestantes: number };
export type DisenoIA = { imagenBase64: string; intentosRestantes: number };

export class IADisenoError extends Error {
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
    if (error instanceof ApiError) throw new IADisenoError(error.status, error.message);
    throw new IADisenoError(502, "No pudimos conectar con el generador de diseño.");
  }
}

export function estadoIADiseno(): Promise<EstadoIADiseno> {
  return reenviar(() => apiFetch<EstadoIADiseno>("/ia-diseno/estado"));
}

export function crearDisenoDesdeCero(datos: {
  descripcion: string;
  colores?: string;
  logoBase64?: string;
}): Promise<DisenoIA> {
  return reenviar(() => apiFetch<DisenoIA>("/ia-diseno/crear", { method: "POST", body: datos }));
}

export function transformarImagenConIA(imagenBase64: string): Promise<DisenoIA> {
  return reenviar(() =>
    apiFetch<DisenoIA>("/ia-diseno/transformar", { method: "POST", body: { imagenBase64 } }),
  );
}
