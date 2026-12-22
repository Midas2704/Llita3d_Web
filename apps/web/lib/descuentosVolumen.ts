import { apiFetch } from "./apiClient";
import { obtenerTokenStaff } from "./session";

export type DescuentoVolumen = {
  id: string;
  cantidadMinima: number;
  porcentaje: number;
  activo: boolean;
  orden: number;
};

// Público: usado en /cotizar, /tienda y el carrito para mostrar el ahorro.
export async function listarDescuentosVolumenPublico(): Promise<DescuentoVolumen[]> {
  try {
    return await apiFetch<DescuentoVolumen[]>("/configuracion/descuentos-volumen");
  } catch {
    return [];
  }
}

export async function listarDescuentosVolumenAdmin(): Promise<DescuentoVolumen[]> {
  const token = await obtenerTokenStaff();
  if (!token) return [];
  return apiFetch<DescuentoVolumen[]>("/configuracion/descuentos-volumen/admin", { token });
}

export async function crearDescuentoVolumen(datos: {
  cantidadMinima: number;
  porcentaje: number;
  activo: boolean;
}): Promise<DescuentoVolumen> {
  const token = await obtenerTokenStaff();
  if (!token) throw new Error("No autenticado.");
  return apiFetch<DescuentoVolumen>("/configuracion/descuentos-volumen", { method: "POST", token, body: datos });
}

export async function actualizarDescuentoVolumen(
  id: string,
  datos: { cantidadMinima: number; porcentaje: number; activo: boolean },
): Promise<DescuentoVolumen> {
  const token = await obtenerTokenStaff();
  if (!token) throw new Error("No autenticado.");
  return apiFetch<DescuentoVolumen>(`/configuracion/descuentos-volumen/${id}`, {
    method: "PUT",
    token,
    body: datos,
  });
}

export async function eliminarDescuentoVolumen(id: string): Promise<void> {
  const token = await obtenerTokenStaff();
  if (!token) throw new Error("No autenticado.");
  await apiFetch<void>(`/configuracion/descuentos-volumen/${id}`, { method: "DELETE", token });
}
