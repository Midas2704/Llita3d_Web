import { apiFetch } from "./apiClient";
import { obtenerTokenStaff } from "./session";
import type { ConfiguracionCalculadora } from "./estadosCalculadora";

export { MATERIALES_IMPRESION, calcularCotizacion } from "./estadosCalculadora";
export type { ConfiguracionCalculadora, ConfiguracionMaterial, ParametrosCalculadora, ResultadoCalculo } from "./estadosCalculadora";

// Configuración de precios de la calculadora (/admin/calculadora), dominio
// PRO: ver apps/api/app/models/produccion.py. A diferencia de Taller/
// Inventario (aún en JSON local, ver lib/store.ts), esta sí vive en Postgres
// desde el inicio.
export async function obtenerConfiguracionCalculadora(): Promise<ConfiguracionCalculadora | null> {
  const token = await obtenerTokenStaff();
  if (!token) return null;
  try {
    return await apiFetch<ConfiguracionCalculadora>("/calculadora/config", { token });
  } catch {
    return null;
  }
}

export async function actualizarConfiguracionCalculadora(
  datos: ConfiguracionCalculadora,
): Promise<ConfiguracionCalculadora | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<ConfiguracionCalculadora>("/calculadora/config", { method: "PUT", token, body: datos });
}
