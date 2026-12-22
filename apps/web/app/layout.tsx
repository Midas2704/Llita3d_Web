import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import LogoWatermark from "@/components/LogoWatermark";
import WhatsAppButton from "@/components/WhatsAppButton";
import BannerPromocional from "@/components/BannerPromocional";
import CookieBanner from "@/components/CookieBanner";
import { CartProvider } from "@/components/carrito/CartContext";
import GoogleAnalytics from "@/components/GoogleAnalytics";
import { obtenerConfiguracionMarca, hexAHslTriple, urlImagenMarca } from "@/lib/marca";
import type { ConfiguracionMarca } from "@/lib/marca";
import { listarMensajesBannerPublico } from "@/lib/marketing";
import type { MensajeBanner } from "@/lib/estadosMarketing";
import { SITE_URL, SITE_NAME, DEFAULT_OG_IMAGE } from "@/lib/seo";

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
  const titulo = `${marca.nombreNegocio} — Impresión 3D personalizada en Chile`;
  const descripcion = `${marca.slogan} Cotiza tu proyecto con ${marca.nombreNegocio}.`;

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: titulo,
      template: `%s | ${SITE_NAME}`,
    },
    description: descripcion,
    keywords: [
      "impresión 3D Chile",
      "impresión 3D personalizada",
      "medallas personalizadas",
      "trofeos 3D",
      "llaveros personalizados",
      "pins personalizados",
      "cotizar impresión 3D",
      "Llita.3D",
    ],
    icons: marca.urlFavicon ? { icon: urlImagenMarca(marca.urlFavicon) } : undefined,
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      locale: "es_CL",
      url: SITE_URL,
      siteName: SITE_NAME,
      title: titulo,
      description: descripcion,
      images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 1200, alt: marca.nombreNegocio }],
    },
    twitter: {
      card: "summary_large_image",
      title: titulo,
      description: descripcion,
      images: [DEFAULT_OG_IMAGE],
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [marca, mensajesBanner] = await Promise.all([
    obtenerMarcaConFallback(),
    obtenerMensajesBannerConFallback(),
  ]);
  const urlLogoIcon = marca.urlLogoIcon ? urlImagenMarca(marca.urlLogoIcon) : null;

  // Colores de marca (admin: /admin/configuracion/marca) como selector
  // ":root" en vez de un atributo style en <html>: así el modo claro
  // (":root.light", mayor especificidad) puede pisarlos con su rosa fijo sin
  // necesitar !important ni JS extra.
  const colorPrimario = hexAHslTriple(marca.colorPrimario);
  const colorAcento = hexAHslTriple(marca.colorAcento);
  const cssVariablesMarca = `:root{--primary:${colorPrimario};--primary-hover:${colorPrimario};--accent:${colorAcento};--ring:${colorPrimario};}`;

  return (
    <html lang="es-CL" className={`h-full antialiased ${inter.variable}`}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: cssVariablesMarca }} />
        {/* Antes de pintar: aplica el modo claro/oscuro guardado para
            evitar el flash de un tema cambiando al otro al cargar. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(localStorage.getItem('tema')==='light'){document.documentElement.classList.add('light')}}catch(e){}",
          }}
        />
      </head>
      <body className="site-background flex min-h-full flex-col font-sans text-foreground">
        <CartProvider>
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
          <CookieBanner />
        </CartProvider>
      </body>
    </html>
  );
}
