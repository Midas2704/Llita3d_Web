import { apiFetch, apiFetchForm } from "./apiClient";
import { obtenerTokenStaff } from "./session";
import type { ConfiguracionMarca, MedioHero } from "./marcaCliente";

export { urlImagenMarca, hexAHslTriple } from "./marcaCliente";
export type { ConfiguracionMarca, MedioHero };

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

export async function subirImagenHero(formData: FormData): Promise<MedioHero | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetchForm<MedioHero>("/configuracion-marca/hero/subir", formData, {
    method: "POST",
    token,
  });
}

export async function listarMediosHero(): Promise<MedioHero[] | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<MedioHero[]>("/configuracion-marca/hero/medios", { token });
}

export async function seleccionarImagenHero(
  variante: "desktop" | "mobile",
  url: string | null,
  alt: string | null,
): Promise<ConfiguracionMarca | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<ConfiguracionMarca>("/configuracion-marca/hero", {
    method: "PUT",
    token,
    body: { variante, url, alt },
  });
}

export async function actualizarPresentacionHero(datos: {
  ajuste: "contain" | "cover";
  posicionX: number;
  posicionY: number;
  zoom: number;
}): Promise<ConfiguracionMarca | undefined> {
  const token = await obtenerTokenStaff();
  if (!token) return undefined;
  return apiFetch<ConfiguracionMarca>("/configuracion-marca/hero/presentacion", {
    method: "PUT",
    token,
    body: datos,
  });
}
