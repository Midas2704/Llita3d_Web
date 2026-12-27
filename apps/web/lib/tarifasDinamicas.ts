import { apiFetch } from "./apiClient";
import { obtenerTokenStaff } from "./session";
import type {
  NuevaTarifaDinamica,
  RecargoCalculado,
  TarifaDinamica,
} from "./tarifasDinamicasTypes";

export type { NuevaTarifaDinamica, RecargoCalculado, TarifaDinamica };

// Tarifas dinámicas (recargo por plazo corto, carga de la semana o fecha
// festiva), gestionables desde /admin/configuracion/tarifas-dinamicas.
// Dominio COM. Solo SUPERADMIN/COMERCIAL puede listar/crear/editar/eliminar
// (ver apps/api/app/api/v1/tarifas_dinamicas.py).

export async function listarTarifasDinamicasAdmin(): Promise<TarifaDinamica[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  try {
    return await apiFetch<TarifaDinamica[]>("/tarifas-dinamicas", { token });
  } catch {
    return [];
  }
}

export async function listarTarifasDinamicasVigentes(): Promise<TarifaDinamica[]> {
  return apiFetch<TarifaDinamica[]>("/tarifas-dinamicas/vigentes");
}

export async function crearTarifaDinamica(
  datos: NuevaTarifaDinamica,
): Promise<TarifaDinamica | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<TarifaDinamica>("/tarifas-dinamicas", { method: "POST", token, body: datos });
}

export async function actualizarTarifaDinamica(
  id: string,
  datos: Partial<NuevaTarifaDinamica>,
): Promise<TarifaDinamica | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<TarifaDinamica>(`/tarifas-dinamicas/${id}`, { method: "PUT", token, body: datos });
}

export async function eliminarTarifaDinamica(id: string): Promise<boolean> {
  const token = await obtenerTokenStaff();
  if (!token) return false;
  await apiFetch<void>(`/tarifas-dinamicas/${id}`, { method: "DELETE", token });
  return true;
}

export async function calcularRecargoDinamico(datos: {
  tipoPedido: "tienda" | "cotizador";
  fechaEntregaDeseada?: string | null;
  cantidadPiezas?: number;
  tipoProducto?: string | null;
}): Promise<RecargoCalculado> {
  return apiFetch<RecargoCalculado>("/tarifas-dinamicas/calcular", { method: "POST", body: datos });
}
