import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import LogoWatermark from "@/components/LogoWatermark";
import WhatsAppButton from "@/components/WhatsAppButton";
import BannerPromocional from "@/components/BannerPromocional";
import GoogleAnalytics from "@/components/GoogleAnalytics";
import { obtenerConfiguracionMarca, hexAHslTriple, urlImagenMarca } from "@/lib/marca";
import type { ConfiguracionMarca } from "@/lib/marca";
import { listarMensajesBannerPublico } from "@/lib/marketing";
import type { MensajeBanner } from "@/lib/estadosMarketing";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const MARCA_DEFECTO: ConfiguracionMarca = {
  nombreNegocio: "Llita.3D",
  slogan:
    "Medallas, trofeos, llaveros, pins y merchandising corporativo, impresos en 3D y personalizados a tu medida.",
  whatsapp: "56948752240",
  colorPrimario: "#2F8AF9",
  colorAcento: "#3EBAF4",
  urlLogo: null,
  urlLogoIcon: null,
  urlFavicon: null,
  redesSociales: {},
  imagenesHero: [],
  heroImagenUrl: null,
  heroImagenAlt: null,
  heroImagenMobilUrl: null,
  heroImagenMobilAlt: null,
  heroAjuste: "contain",
  heroPosicionX: 50,
  heroPosicionY: 50,
  heroZoom: 100,
};

// Si el backend no responde (p. ej. durante el build sin API arriba), el
// sitio sigue viéndose como hoy en vez de romper la carga.
async function obtenerMarcaConFallback(): Promise<ConfiguracionMarca> {
  try {
    return await obtenerConfiguracionMarca();
  } catch {
    return MARCA_DEFECTO;
  }
}

// Si el backend no responde, el sitio sigue cargando sin el banner en vez de
// romper la página.
async function obtenerMensajesBannerConFallback(): Promise<MensajeBanner[]> {
  try {
    return await listarMensajesBannerPublico();
  } catch {
    return [];
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const marca = await obtenerMarcaConFallback();
  return {
    title: `${marca.nombreNegocio} — Impresión 3D personalizada`,
    description: `${marca.slogan} Cotiza tu proyecto con ${marca.nombreNegocio}.`,
    icons: marca.urlFavicon ? { icon: urlImagenMarca(marca.urlFavicon) } : undefined,
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [marca, mensajesBanner] = await Promise.all([
    obtenerMarcaConFallback(),
    obtenerMensajesBannerConFallback(),
  ]);
  const urlLogoIcon = marca.urlLogoIcon ? urlImagenMarca(marca.urlLogoIcon) : null;

  const variablesTema = {
    "--primary": hexAHslTriple(marca.colorPrimario),
    "--primary-hover": hexAHslTriple(marca.colorPrimario),
    "--accent": hexAHslTriple(marca.colorAcento),
    "--ring": hexAHslTriple(marca.colorPrimario),
  } as React.CSSProperties;

  return (
    <html
      lang="es-CL"
      className={`h-full antialiased ${inter.variable}`}
      style={variablesTema}
    >
      <body className="site-background flex min-h-full flex-col font-sans text-foreground">
        <BannerPromocional mensajes={mensajesBanner} />
        <LogoWatermark />
        <Header nombreNegocio={marca.nombreNegocio} urlLogoIcon={urlLogoIcon} />
        <main className="flex-1">{children}</main>
        <Footer
          nombreNegocio={marca.nombreNegocio}
          slogan={marca.slogan}
          urlLogoIcon={urlLogoIcon}
          whatsapp={marca.whatsapp}
          redesSociales={marca.redesSociales}
        />
        <WhatsAppButton numero={marca.whatsapp} />
        <GoogleAnalytics measurementId={process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? ""} />
      </body>
    </html>
  );
}
