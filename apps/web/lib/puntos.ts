import { apiFetch } from "./apiClient";
import { obtenerTokenCliente, obtenerTokenStaff } from "./session";

export type ConfiguracionPuntos = {
  clpPorPunto: number;
  valorPuntoClp: number;
  activo: boolean;
};

export type MovimientoPuntos = {
  id: string;
  tipo: "ACUMULACION" | "CANJE" | "AJUSTE";
  puntos: number;
  nota: string | null;
  pedidoReferencia: string | null;
  creadoEn: string;
};

export type MisPuntos = {
  saldo: number;
  valorPuntoClp: number;
  historial: MovimientoPuntos[];
};

export type RankingCliente = {
  clienteId: string;
  nombre: string;
  email: string;
  puntosSaldo: number;
};

// Pública: se usa en /carrito para calcular el descuento de un canje sin
// requerir sesión de staff (ver GET /puntos/config en apps/api).
export async function obtenerConfiguracionPuntosPublica(): Promise<ConfiguracionPuntos | null> {
  try {
    return await apiFetch<ConfiguracionPuntos>("/puntos/config");
  } catch {
    return null;
  }
}

export async function obtenerMisPuntos(): Promise<MisPuntos | null> {
  const token = await obtenerTokenCliente();
  if (!token) return null;
  try {
    return await apiFetch<MisPuntos>("/puntos/mios", { token });
  } catch {
    return null;
  }
}

export async function obtenerConfiguracionPuntosAdmin(): Promise<ConfiguracionPuntos | null> {
  const token = await obtenerTokenStaff();
  if (!token) return null;
  try {
    return await apiFetch<ConfiguracionPuntos>("/admin/puntos/config", { token });
  } catch {
    return null;
  }
}

export async function actualizarConfiguracionPuntos(
  datos: ConfiguracionPuntos,
): Promise<ConfiguracionPuntos | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<ConfiguracionPuntos>("/admin/puntos/config", { method: "PUT", token, body: datos });
}

export async function obtenerRankingPuntos(): Promise<RankingCliente[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  try {
    return await apiFetch<RankingCliente[]>("/admin/puntos/ranking", { token });
  } catch {
    return [];
  }
}
