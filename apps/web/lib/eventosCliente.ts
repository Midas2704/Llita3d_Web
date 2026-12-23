// Helpers de eventos seguros para usar desde componentes cliente: a
// diferencia de lib/eventos.ts, este archivo no importa next/headers
// (lib/session.ts), así que no rompe el bundle del navegador.
export type TipoEvento = "PASADO" | "PROXIMO";

export type FotoGaleria = {
  url: string;
  caption: string;
};

export type Evento = {
  id: string;
  titulo: string;
  descripcion: string;
  tipo: TipoEvento;
  fechaInicio: string;
  fechaFin: string | null;
  lugar: string;
  fotoPortadaUrl: string | null;
  galeria: FotoGaleria[];
  videoUrl: string | null;
  destacado: boolean;
  visible: boolean;
  orden: number;
  creadoEn: string;
  actualizadoEn: string;
};

const API_PUBLIC_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export function urlImagenEvento(imagenUrl: string): string {
  return new URL(imagenUrl, API_PUBLIC_URL).toString();
}

export function idVideoYoutube(videoUrl: string): string | null {
  try {
    const url = new URL(videoUrl);
    if (url.hostname.includes("youtu.be")) {
      return url.pathname.slice(1) || null;
    }
    if (url.hostname.includes("youtube.com")) {
      if (url.pathname === "/watch") return url.searchParams.get("v");
      if (url.pathname.startsWith("/embed/")) return url.pathname.split("/embed/")[1] || null;
    }
    return null;
  } catch {
    return null;
  }
}

export function urlEmbedVideo(videoUrl: string): string | null {
  const idYoutube = idVideoYoutube(videoUrl);
  if (idYoutube) return `https://www.youtube.com/embed/${idYoutube}`;

  try {
    const url = new URL(videoUrl);
    if (url.hostname.includes("vimeo.com")) {
      const id = url.pathname.split("/").filter(Boolean).pop();
      if (id) return `https://player.vimeo.com/video/${id}`;
    }
  } catch {
    return null;
  }
  return null;
}
