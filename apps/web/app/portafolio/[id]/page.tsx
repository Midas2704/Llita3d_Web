import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerTrabajoPublico, urlImagenPortafolio } from "@/lib/portafolio";

export const dynamic = "force-dynamic";

type Params = { params: { id: string } };

export async function generateMetadata({ params }: Params) {
  const trabajo = await obtenerTrabajoPublico(params.id);
  return { title: trabajo ? `${trabajo.titulo} — Llita.3D` : "Portafolio — Llita.3D" };
}

export default async function TrabajoPage({ params }: Params) {
  const trabajo = await obtenerTrabajoPublico(params.id);
  if (!trabajo) notFound();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <Link href="/portafolio" className="text-sm text-primary hover:underline">
        ← Volver al portafolio
      </Link>
      <h1 className="mt-4 text-3xl font-bold">{trabajo.titulo}</h1>
      <p className="mt-1 text-xs uppercase tracking-wide text-muted-foreground">{trabajo.categoria}</p>

      <img
        src={urlImagenPortafolio(trabajo.imagenUrl)}
        alt={trabajo.titulo}
        className="mt-6 h-80 w-full rounded-xl object-cover sm:h-96"
      />

      <p className="mt-6 text-muted-foreground">{trabajo.descripcion}</p>

      <Link
        href="/cotizar"
        className="mt-8 inline-block rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-hover"
      >
        Quiero un proyecto similar
      </Link>
    </div>
  );
}
