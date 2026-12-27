import { apiFetch, ApiError } from "./apiClient";
import { obtenerTokenStaff } from "./session";

// Tarifas de envío por región (/admin/logistica/tarifas). El checkout del
// cliente usa GET /envios/tarifas-activas, sin autenticación (ver
// app/api/mi-cuenta/.../pago/opciones y CheckoutForm).
export type TarifaEnvio = {
  id: string;
  region: string;
  precio: number;
  activa: boolean;
  creadaEn: string;
};

export async function listarTarifasEnvio(): Promise<TarifaEnvio[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  try {
    return await apiFetch<TarifaEnvio[]>("/envios/tarifas", { token });
  } catch {
    return [];
  }
}

export async function listarTarifasEnvioActivas(): Promise<TarifaEnvio[]> {
  try {
    return await apiFetch<TarifaEnvio[]>("/envios/tarifas-activas");
  } catch {
    return [];
  }
}

export async function crearTarifaEnvio(datos: {
  region: string;
  precio: number;
  activa?: boolean;
}): Promise<TarifaEnvio | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<TarifaEnvio>("/envios/tarifas", { method: "POST", token, body: datos });
}

export async function actualizarTarifaEnvio(
  id: string,
  datos: Partial<{ region: string; precio: number; activa: boolean }>,
): Promise<TarifaEnvio | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  try {
    return await apiFetch<TarifaEnvio>(`/envios/tarifas/${encodeURIComponent(id)}`, {
      method: "PUT",
      token,
      body: datos,
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}

export async function eliminarTarifaEnvio(id: string): Promise<boolean> {
  const token = await obtenerTokenStaff();
  if (!token) return false;
  try {
    await apiFetch<void>(`/envios/tarifas/${encodeURIComponent(id)}`, { method: "DELETE", token });
    return true;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return false;
    throw error;
  }
}
