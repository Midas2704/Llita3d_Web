import { apiFetch } from "./apiClient";
import { obtenerTokenStaff } from "./session";

// Configuración de pagos (/admin/configuracion/pagos): % de descuento por
// transferencia (antes hardcodeado en apps/api, ver DESCUENTO_TRANSFERENCIA)
// y las condiciones de pago de pedidos personalizados (adelanto + saldo al
// recibir; la tienda siempre paga 100% al momento, sin excepción).
export type ConfiguracionPagos = {
  descuentoTransferenciaPct: number;
  adelantoPedidoPersonalizadoPct: number;
  textoCondicionesPago: string;
  pagoAlRecibirHabilitado: boolean;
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
