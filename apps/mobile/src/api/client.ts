import * as SecureStore from "expo-secure-store";

const TOKEN_KEY = "llita3d_token";

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "https://api.llita3d.cl";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function getToken(): Promise<string | null> {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function setToken(token: string | null): Promise<void> {
  if (token) {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  } else {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  auth?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, auth = true } = options;
  const headers: Record<string, string> = { "Content-Type": "application/json" };

  if (auth) {
    const token = await getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}/api/v1${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  const data = text ? JSON.parse(text) : undefined;

  if (!response.ok) {
    const message =
      (data && (data.detail || data.message)) || `Error ${response.status} al conectar con la API.`;
    throw new ApiError(response.status, typeof message === "string" ? message : "Error inesperado.");
  }

  return data as T;
}

/**
 * Para endpoints multipart/form-data (comprobantes de pago). No fijamos
 * Content-Type a mano: fetch lo arma con el boundary correcto a partir del
 * FormData.
 */
export async function apiRequestFormData<T>(path: string, formData: FormData): Promise<T> {
  const headers: Record<string, string> = {};
  const token = await getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_URL}/api/v1${path}`, {
    method: "POST",
    headers,
    body: formData,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  const data = text ? JSON.parse(text) : undefined;

  if (!response.ok) {
    const message =
      (data && (data.detail || data.message)) || `Error ${response.status} al conectar con la API.`;
    throw new ApiError(response.status, typeof message === "string" ? message : "Error inesperado.");
  }

  return data as T;
}
