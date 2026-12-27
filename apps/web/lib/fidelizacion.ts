import { apiFetch } from "./apiClient";
import { obtenerTokenCliente, obtenerTokenStaff } from "./session";

// Tarjeta de fidelización (sellos por compra): un sello por pedido entregado,
// recompensa al completar la tarjeta. Ver apps/api .../fidelizacion.py.
export type TipoRecompensaFidelizacion =
  | "DESCUENTO_10PCT"
  | "DESCUENTO_20PCT"
  | "ENVIO_GRATIS"
  | "MATERIAL_PREMIUM"
  | "PERSONALIZADO";

export type Recompensa = {
  id: string;
  numeroRecompensa: number;
  tipo: TipoRecompensaFidelizacion;
  descripcion: string;
  canjeada: boolean;
  creadoEn: string;
  canjeadaEn: string | null;
};

export type Sello = {
  selloNumero: number;
  creadoEn: string;
};

export type MiTarjeta = {
  tieneTarjeta: boolean;
  sellosActuales: number;
  sellosParaRecompensa: number;
  recompensasGanadas: number;
  recompensasCanjeadas: number;
  sellos: Sello[];
  recompensas: Recompensa[];
};

export type TarjetaAdmin = {
  id: string;
  clienteId: string;
  clienteNombre: string;
  clienteEmail: string;
  sellosActuales: number;
  sellosParaRecompensa: number;
  recompensasGanadas: number;
  recompensasCanjeadas: number;
  recompensasPendientes: number;
  activa: boolean;
  creadoEn: string;
};

export type ConfigFidelizacion = {
  activa: boolean;
  sellosParaRecompensa: number;
  tipoRecompensa: TipoRecompensaFidelizacion;
  descripcionRecompensa: string;
  mostrarProgresoPublico: boolean;
};

// Público: usado en la home y /mi-cuenta para saber si el programa está activo.
export async function obtenerConfigFidelizacionPublica(): Promise<ConfigFidelizacion | undefined> {
  try {
    return await apiFetch<ConfigFidelizacion>("/fidelizacion/config");
  } catch {
    return undefined;
  }
}

export async function obtenerMiTarjeta(): Promise<MiTarjeta | undefined> {
  const token = await obtenerTokenCliente();
  if (!token) return undefined;
  try {
    return await apiFetch<MiTarjeta>("/fidelizacion/mi-tarjeta", { token });
  } catch {
    return undefined;
  }
}

export async function obtenerConfigFidelizacionAdmin(): Promise<ConfigFidelizacion | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  try {
    return await apiFetch<ConfigFidelizacion>("/admin/fidelizacion/config", { token });
  } catch {
    return undefined;
  }
}

export async function actualizarConfigFidelizacion(
  datos: ConfigFidelizacion,
): Promise<ConfigFidelizacion | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<ConfigFidelizacion>("/admin/fidelizacion/config", { method: "PUT", token, body: datos });
}

export async function listarTarjetasAdmin(soloConPendientes = false): Promise<TarjetaAdmin[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  try {
    return await apiFetch<TarjetaAdmin[]>("/admin/fidelizacion/tarjetas", {
      token,
      params: { con_recompensas_pendientes: soloConPendientes ? "true" : undefined },
    });
  } catch {
    return [];
  }
}

export async function canjearRecompensa(
  tarjetaId: string,
  numeroRecompensa: number,
): Promise<TarjetaAdmin | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<TarjetaAdmin>(`/admin/fidelizacion/tarjetas/${tarjetaId}/canjear-recompensa`, {
    method: "POST",
    token,
    body: { numeroRecompensa },
  });
}

export async function ajustarSellos(
  tarjetaId: string,
  delta: number,
  nota: string,
): Promise<TarjetaAdmin | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<TarjetaAdmin>(`/admin/fidelizacion/tarjetas/${tarjetaId}/ajustar-sellos`, {
    method: "POST",
    token,
    body: { delta, nota },
  });
}
