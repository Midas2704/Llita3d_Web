import Link from "next/link";
import { notFound } from "next/navigation";
import { listarPortafolioPublico, obtenerTrabajoPublico, urlImagenPortafolio } from "@/lib/portafolio";
import TrabajoHero from "./TrabajoHero";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

type Params = { params: { id: string } };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const trabajo = await obtenerTrabajoPublico(params.id);
  if (!trabajo) return { title: "Portafolio" };

  const descripcion = trabajo.descripcion
    ? trabajo.descripcion.slice(0, 160)
    : `${trabajo.titulo}, trabajo de impresión 3D realizado por Llita.3D.`;

  return {
    title: trabajo.titulo,
    description: descripcion,
    alternates: { canonical: `/portafolio/${trabajo.id}` },
    openGraph: {
      title: trabajo.titulo,
      description: descripcion,
      images: [{ url: urlImagenPortafolio(trabajo.imagenUrl) }],
    },
  };
}

export default async function TrabajoPage({ params }: Params) {
  const trabajo = await obtenerTrabajoPublico(params.id);
  if (!trabajo) notFound();

  const relacionados = (await listarPortafolioPublico())
    .filter((t) => t.id !== trabajo.id && t.categoria === trabajo.categoria)
    .slice(0, 3);

  return (
    <div>
      <TrabajoHero
        imagenUrl={urlImagenPortafolio(trabajo.imagenUrl)}
        titulo={trabajo.titulo}
        categoria={trabajo.categoria}
      />

      <div className="mx-auto max-w-4xl px-4 py-10">
        <Link href="/portafolio" className="text-sm text-primary hover:underline">
          ← Volver al portafolio
        </Link>

        <p className="mt-6 text-muted-foreground">{trabajo.descripcion}</p>

        <Link
          href="/cotizar"
          className="mt-8 inline-block rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          Quiero un proyecto similar
        </Link>

        {relacionados.length > 0 && (
          <div className="mt-14 border-t border-border pt-10">
            <p className="text-lg font-bold">Más trabajos de {trabajo.categoria}</p>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {relacionados.map((t) => (
                <Link
                  key={t.id}
                  href={`/portafolio/${t.id}`}
                  className="group overflow-hidden rounded-xl border border-border bg-surface transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg"
                >
                  <img
                    src={urlImagenPortafolio(t.imagenUrl)}
                    alt={t.titulo}
                    loading="lazy"
                    decoding="async"
                    className="h-36 w-full bg-background object-contain transition-transform duration-500 group-hover:scale-105"
                  />
                  <p className="p-3 text-sm font-semibold group-hover:text-primary">{t.titulo}</p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
