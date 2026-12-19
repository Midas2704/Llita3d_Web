import { apiFetch, apiFetchForm } from "./apiClient";
import { obtenerTokenStaff } from "./session";
import type { ConfiguracionMarca } from "./marcaCliente";

export { urlImagenMarca, hexAHslTriple } from "./marcaCliente";
export type { ConfiguracionMarca };

// Pública: la consume tanto el layout (logo/colores/nombre/whatsapp) como el
// panel admin para precargar el formulario.
export async function obtenerConfiguracionMarca(): Promise<ConfiguracionMarca> {
  return apiFetch<ConfiguracionMarca>("/configuracion-marca");
}

export async function actualizarConfiguracionMarca(
  datos: Partial<Pick<ConfiguracionMarca, "nombreNegocio" | "slogan" | "whatsapp" | "colorPrimario" | "colorAcento" | "redesSociales">>,
): Promise<ConfiguracionMarca | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<ConfiguracionMarca>("/configuracion-marca", { method: "PUT", token, body: datos });
}

export async function actualizarImagenMarca(
  campo: "logo" | "logo-icon" | "favicon",
  formData: FormData,
): Promise<ConfiguracionMarca | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetchForm<ConfiguracionMarca>(`/configuracion-marca/${campo}`, formData, {
    method: "PUT",
    token,
  });
}

export async function agregarImagenHero(formData: FormData): Promise<ConfiguracionMarca | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetchForm<ConfiguracionMarca>("/configuracion-marca/hero", formData, {
    method: "POST",
    token,
  });
}

export async function reordenarImagenesHero(imagenesHero: string[]): Promise<ConfiguracionMarca | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<ConfiguracionMarca>("/configuracion-marca/hero", {
    method: "PUT",
    token,
    body: { imagenesHero },
  });
}
