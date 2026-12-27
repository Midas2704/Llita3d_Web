import { apiFetch } from "./apiClient";
import { obtenerTokenStaff } from "./session";

// Términos y condiciones de compra (/terminos público, /admin/configuracion/terminos).
export type TerminosCondiciones = {
  condicionesGenerales: string;
  plazosEntrega: string;
  condicionesPago: string;
  cancelaciones: string;
  politicaDevoluciones: string;
};

const TERMINOS_VACIOS: TerminosCondiciones = {
  condicionesGenerales: "",
  plazosEntrega: "",
  condicionesPago: "",
  cancelaciones: "",
  politicaDevoluciones: "",
};

// Pública: la consumen tanto la página /terminos como el panel admin para precargar el formulario.
export async function obtenerTerminosCondiciones(): Promise<TerminosCondiciones> {
  try {
    return await apiFetch<TerminosCondiciones>("/configuracion/terminos");
  } catch {
    return TERMINOS_VACIOS;
  }
}

export async function actualizarTerminosCondiciones(
  datos: Partial<TerminosCondiciones>,
): Promise<TerminosCondiciones | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<TerminosCondiciones>("/configuracion/terminos", { method: "PUT", token, body: datos });
}
