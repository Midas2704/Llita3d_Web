// Constantes y helpers de SEO compartidos (metadatos, canonical, JSON-LD).
// Dominio real: llita3d.cl (ver .env.example / docs del repo).
export const SITE_URL = "https://llita3d.cl";
export const SITE_NAME = "Llita.3D";
export const DEFAULT_OG_IMAGE = "/logo.jpg";

export function urlAbsoluta(ruta: string): string {
  return new URL(ruta, SITE_URL).toString();
}
