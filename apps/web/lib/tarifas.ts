import { apiFetch } from "./apiClient";
import { obtenerTokenStaff } from "./session";
import type { NuevaTarifaBase, TarifaBase } from "./tarifasTypes";

export type { NuevaTarifaBase, TarifaBase };

// Tarifario base personalizado por categoría, gestionable desde
// /admin/tarifas (dominio COM). Solo staff con rol SUPERADMIN/COMERCIAL/CRM
// puede listar; crear/editar/eliminar/reordenar requiere SUPERADMIN/COMERCIAL
// (ver apps/api/app/api/v1/tarifas.py).

export async function listarTarifasAdmin(): Promise<TarifaBase[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  try {
    return await apiFetch<TarifaBase[]>("/tarifas", { token });
  } catch {
    return [];
  }
}

export async function listarTarifasPublicas(categoria?: string): Promise<TarifaBase[]> {
  try {
    return await apiFetch<TarifaBase[]>("/tarifas/publicas", { params: { categoria } });
  } catch {
    return [];
  }
}

export async function crearTarifaBase(datos: NuevaTarifaBase): Promise<TarifaBase | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<TarifaBase>("/tarifas", { method: "POST", token, body: datos });
}

export async function actualizarTarifaBase(
  id: string,
  datos: Partial<NuevaTarifaBase>,
): Promise<TarifaBase | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<TarifaBase>(`/tarifas/${id}`, { method: "PUT", token, body: datos });
}

export async function reordenarTarifas(
  items: { id: string; orden: number }[],
): Promise<TarifaBase[] | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<TarifaBase[]>("/tarifas/orden", { method: "PATCH", token, body: { items } });
}

export async function eliminarTarifaBase(id: string): Promise<boolean> {
  const token = await obtenerTokenStaff();
  if (!token) return false;
  await apiFetch<void>(`/tarifas/${id}`, { method: "DELETE", token });
  return true;
}
