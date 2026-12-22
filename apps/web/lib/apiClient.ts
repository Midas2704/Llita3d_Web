// Cliente HTTP hacia el backend FastAPI (apps/api). Se usa solo desde código
// de servidor (route handlers y server components): nunca se expone al
// navegador, por eso puede usar una URL interna de red (docker-compose) en
// vez de NEXT_PUBLIC_API_URL.
export const API_BASE_URL = process.env.API_INTERNAL_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  issues?: Record<string, string[]>;

  constructor(status: number, message: string, issues?: Record<string, string[]>) {
    super(message);
    this.status = status;
    this.issues = issues;
  }
}

type Opciones = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  token?: string;
  body?: unknown;
  params?: Record<string, string | undefined>;
};

export async function apiFetch<T>(path: string, opciones: Opciones = {}): Promise<T> {
  const url = new URL(`/api/v1${path}`, API_BASE_URL);
  if (opciones.params) {
    for (const [clave, valor] of Object.entries(opciones.params)) {
      if (valor !== undefined && valor !== "") url.searchParams.set(clave, valor);
    }
  }

  const headers: Record<string, string> = {};
  if (opciones.body !== undefined) headers["Content-Type"] = "application/json";
  if (opciones.token) headers["Authorization"] = `Bearer ${opciones.token}`;

  const response = await fetch(url, {
    method: opciones.method ?? "GET",
    headers,
    body: opciones.body !== undefined ? JSON.stringify(opciones.body) : undefined,
    cache: "no-store",
  });

  if (response.status === 204) return undefined as T;

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const detalle = typeof data?.detail === "string" ? data.detail : "Ocurrió un error inesperado.";
    throw new ApiError(response.status, detalle, data?.issues);
  }
  return data as T;
}

// Variante para subir archivos (multipart/form-data), p. ej. imágenes del
// portafolio. No se usa apiFetch porque esa siempre envía JSON.
export async function apiFetchForm<T>(
  path: string,
  formData: FormData,
  opciones: { method?: "POST" | "PUT"; token?: string } = {},
): Promise<T> {
  const url = new URL(`/api/v1${path}`, API_BASE_URL);
  const headers: Record<string, string> = {};
  if (opciones.token) headers["Authorization"] = `Bearer ${opciones.token}`;

  const response = await fetch(url, {
    method: opciones.method ?? "POST",
    headers,
    body: formData,
    cache: "no-store",
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const detalle = typeof data?.detail === "string" ? data.detail : "Ocurrió un error inesperado.";
    throw new ApiError(response.status, detalle, data?.issues);
  }
  return data as T;
}
