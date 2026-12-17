import Link from "next/link";
import { notFound } from "next/navigation";
import { trabajosPortafolio, getTrabajo } from "@/data/portafolio";
import PlaceholderImage from "@/components/PlaceholderImage";
import FadeIn from "@/components/FadeIn";

export function generateStaticParams() {
  return trabajosPortafolio.map((t) => ({ slug: t.slug }));
}

type Params = { params: { slug: string } };

export function generateMetadata({ params }: Params) {
  const trabajo = getTrabajo(params.slug);
  return { title: trabajo ? `${trabajo.titulo} — Llita.3D` : "Portafolio — Llita.3D" };
}

export default function TrabajoPage({ params }: Params) {
  const trabajo = getTrabajo(params.slug);
  if (!trabajo) notFound();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <Link href="/portafolio" className="text-sm text-sky-600 hover:underline">
        ← Volver al portafolio
      </Link>
      <h1 className="mt-4 text-3xl font-bold">{trabajo.titulo}</h1>
      <p className="mt-1 text-xs uppercase tracking-wide text-neutral-500">{trabajo.categoria}</p>

      <FadeIn y={12} className="mt-6 grid gap-3 sm:grid-cols-2">
        {trabajo.imagenes.map((img) => (
          <PlaceholderImage key={img} seed={img} label={trabajo.titulo} className="h-56 w-full rounded-xl" />
        ))}
      </FadeIn>

      <p className="mt-6 text-neutral-600 dark:text-neutral-400">{trabajo.descripcion}</p>

      <Link
        href="/cotizar"
        className="mt-8 inline-block rounded-full bg-sky-600 px-6 py-3 text-sm font-semibold text-white transition-transform duration-200 hover:scale-105 hover:bg-sky-700"
      >
        Quiero un proyecto similar
      </Link>
    </div>
  );
}
