// Tipos y helpers de configuración de marca seguros para componentes cliente
// (sin next/headers), igual patrón que portafolioCliente.ts.
export type ConfiguracionMarca = {
  nombreNegocio: string;
  slogan: string;
  whatsapp: string;
  colorPrimario: string;
  colorAcento: string;
  urlLogo: string | null;
  urlLogoIcon: string | null;
  urlFavicon: string | null;
  redesSociales: Record<string, string>;
  imagenesHero: string[];
  heroImagenUrl: string | null;
  heroImagenAlt: string | null;
  heroImagenMobilUrl: string | null;
  heroImagenMobilAlt: string | null;
  heroAjuste: "contain" | "cover";
  heroPosicionX: number;
  heroPosicionY: number;
  heroZoom: number;
};

export type MedioHero = {
  id: string;
  url: string;
  alt: string | null;
  esAnimado: boolean;
  creadoEn: string;
};

const API_PUBLIC_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export function urlImagenMarca(imagenUrl: string): string {
  // Las imágenes subidas desde /admin quedan en la API ("/uploads/marca/...")
  // y necesitan el host de la API. Un asset propio de apps/web/public (p. ej.
  // el GIF por defecto del Hero) ya es servido por Next.js: se deja tal cual.
  if (!imagenUrl.startsWith("/uploads/")) return imagenUrl;
  return new URL(imagenUrl, API_PUBLIC_URL).toString();
}

// Convierte un color hex (#RRGGBB) al triple "H S% L%" que usan las variables
// CSS del tema (globals.css: --primary, --accent, etc. sin la función hsl()).
export function hexAHslTriple(hex: string): string {
  const limpio = hex.replace("#", "");
  const r = parseInt(limpio.slice(0, 2), 16) / 255;
  const g = parseInt(limpio.slice(2, 4), 16) / 255;
  const b = parseInt(limpio.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
    }
    h /= 6;
  }

  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}
