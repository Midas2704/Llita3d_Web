import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Calendar, MapPin } from "lucide-react";
import { obtenerEventoPublico, urlEmbedVideo, urlImagenEvento } from "@/lib/eventos";
import TextoFormateado from "@/components/TextoFormateado";

export const dynamic = "force-dynamic";

type Params = { params: { id: string } };

function formatearFecha(fecha: string, fechaFin?: string | null): string {
  const opciones: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" };
  const inicio = new Date(`${fecha}T00:00:00`).toLocaleDateString("es-CL", opciones);
  if (!fechaFin || fechaFin === fecha) return inicio;
  const fin = new Date(`${fechaFin}T00:00:00`).toLocaleDateString("es-CL", opciones);
  return `${inicio} — ${fin}`;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const evento = await obtenerEventoPublico(params.id);
  if (!evento) return { title: "Eventos" };

  const descripcion = evento.descripcion
    ? evento.descripcion.slice(0, 160)
    : `${evento.titulo}, evento de Llita.3D.`;

  return {
    title: evento.titulo,
    description: descripcion,
    alternates: { canonical: `/eventos/${evento.id}` },
    openGraph: {
      title: evento.titulo,
      description: descripcion,
      images: evento.fotoPortadaUrl ? [{ url: urlImagenEvento(evento.fotoPortadaUrl) }] : undefined,
    },
  };
}

export default async function EventoDetallePage({ params }: Params) {
  const evento = await obtenerEventoPublico(params.id);
  if (!evento) notFound();

  const embedVideo = evento.videoUrl ? urlEmbedVideo(evento.videoUrl) : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <Link href="/eventos" className="text-sm text-primary hover:underline">
        ← Volver a eventos
      </Link>

      <span className="mt-4 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        {evento.tipo === "PROXIMO" ? "Próximo evento" : "Experiencia pasada"}
      </span>
      <h1 className="mt-4 text-3xl font-bold">{evento.titulo}</h1>
      <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Calendar size={15} aria-hidden />
          {formatearFecha(evento.fechaInicio, evento.fechaFin)}
        </span>
        {evento.lugar && (
          <span className="flex items-center gap-1.5">
            <MapPin size={15} aria-hidden />
            {evento.lugar}
          </span>
        )}
      </div>

      {evento.fotoPortadaUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={urlImagenEvento(evento.fotoPortadaUrl)}
          alt={evento.titulo}
          className="mt-6 max-h-[32rem] w-full rounded-xl bg-background object-contain"
        />
      )}

      {evento.descripcion && (
        <TextoFormateado texto={evento.descripcion} className="mt-6 text-muted-foreground" />
      )}

      {embedVideo && (
        <div className="mt-8 aspect-video w-full overflow-hidden rounded-xl border border-border">
          <iframe
            src={embedVideo}
            title={`Video de ${evento.titulo}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full"
          />
        </div>
      )}

      {evento.galeria.length > 0 && (
        <div className="mt-8">
          <h2 className="text-xl font-bold">Galería de fotos</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {evento.galeria.map((foto, i) => (
              <figure key={i} className="overflow-hidden rounded-xl border border-border bg-surface">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={urlImagenEvento(foto.url)}
                  alt={foto.caption || evento.titulo}
                  className="h-56 w-full bg-background object-contain"
                />
                {foto.caption && (
                  <figcaption className="p-3 text-sm text-muted-foreground">{foto.caption}</figcaption>
                )}
              </figure>
            ))}
          </div>
        </div>
      )}

      <Link
        href="/cotizar"
        className="mt-10 inline-block rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-hover"
      >
        Pide tu cotización
      </Link>
    </div>
  );
}
