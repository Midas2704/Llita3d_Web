import type { MetadataRoute } from "next";

// PWA mínima: solo lo necesario para que el navegador permita pedir permiso
// de notificaciones push e instalar el sitio como app (sin cache offline).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Llita.3D",
    short_name: "Llita.3D",
    description: "Impresión 3D personalizada en Chile: medallas, trofeos, llaveros y más.",
    start_url: "/mi-cuenta",
    display: "standalone",
    background_color: "#0B1220",
    theme_color: "#2F8AF9",
    icons: [
      {
        src: "/logo.jpg",
        sizes: "1254x1254",
        type: "image/jpeg",
      },
    ],
  };
}
