import { apiFetch } from "./apiClient";
import { obtenerTokenStaff } from "./session";

// Configuración de pagos (/admin/configuracion/pagos): % de descuento por
// transferencia, antes hardcodeado en apps/api (DESCUENTO_TRANSFERENCIA).
export type ConfiguracionPagos = {
  descuentoTransferenciaPct: number;
};

export async function obtenerConfiguracionPagos(): Promise<ConfiguracionPagos | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<ConfiguracionPagos>("/configuracion/pagos", { token });
}

export async function actualizarConfiguracionPagos(
  datos: ConfiguracionPagos,
): Promise<ConfiguracionPagos | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<ConfiguracionPagos>("/configuracion/pagos", { method: "PUT", token, body: datos });
}
