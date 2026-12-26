import Link from "next/link";
import { notFound } from "next/navigation";
import { listarPortafolioPublico, obtenerTrabajoPublico, urlImagenPortafolio } from "@/lib/portafolio";
import { urlAbsoluta } from "@/lib/seo";
import BotonesCompartir from "@/components/BotonesCompartir";
import { elegirRelacionados } from "@/lib/relacionados";
import PortafolioRelacionados from "@/components/portafolio/PortafolioRelacionados";
import TrabajoFoto from "./TrabajoFoto";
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

  const trabajos = await listarPortafolioPublico();
  const relacionados = elegirRelacionados(
    trabajos,
    trabajo,
    (t) => t.id,
    (t) => t.categoria,
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <Link href="/portafolio" className="text-sm text-primary hover:underline">
        ← Volver al portafolio
      </Link>
      <h1 className="mt-4 text-3xl font-bold">{trabajo.titulo}</h1>
      <p className="mt-1 text-xs uppercase tracking-wide text-muted-foreground">{trabajo.categoria}</p>

      <TrabajoFoto src={urlImagenPortafolio(trabajo.imagenUrl)} alt={trabajo.titulo} />

      <p className="mt-6 text-muted-foreground">{trabajo.descripcion}</p>

      <div className="mt-6">
        <BotonesCompartir
          url={urlAbsoluta(`/portafolio/${trabajo.id}`)}
          texto={`${trabajo.titulo} — Llita.3D`}
        />
      </div>

      <Link
        href="/cotizar"
        className="mt-8 inline-block rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-hover"
      >
        Quiero un proyecto similar
      </Link>

      <PortafolioRelacionados trabajos={relacionados} />
    </div>
  );
}
