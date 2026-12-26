import { apiFetch } from "./apiClient";

// Condiciones de pago públicas (ver /admin/configuracion/pagos): lo que
// necesita mostrar la web (cotizador, checkout, /condiciones-de-pago) sobre
// el adelanto de pedidos personalizados. Sin auth, a diferencia de
// ConfiguracionPagos (que incluye el % de descuento por transferencia, un
// detalle interno de pricing).
export type CondicionesPagoPublicas = {
  adelantoPedidoPersonalizadoPct: number;
  textoCondicionesPago: string;
  pagoAlRecibirHabilitado: boolean;
  cuotasHabilitado: boolean;
  cuotasMontoMinimo: number;
  cuotasMaximas: number;
};

export async function obtenerCondicionesPagoPublicas(): Promise<CondicionesPagoPublicas | undefined> {
  try {
    return await apiFetch<CondicionesPagoPublicas>("/configuracion/pagos/publico");
  } catch {
    return undefined;
  }
}
