import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { obtenerArticuloPublico } from "@/lib/blog";
import MarkdownBlog from "@/components/MarkdownBlog";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

type Params = { params: { slug: string } };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const articulo = await obtenerArticuloPublico(params.slug);
  if (!articulo) return { title: "Artículo" };
  return {
    title: articulo.titulo,
    description: articulo.resumen || articulo.titulo,
    alternates: { canonical: `/blog/${articulo.slug}` },
    openGraph: {
      title: articulo.titulo,
      description: articulo.resumen || articulo.titulo,
      url: `${SITE_URL}/blog/${articulo.slug}`,
    },
  };
}

export default async function ArticuloBlogPage({ params }: Params) {
  const articulo = await obtenerArticuloPublico(params.slug);
  if (!articulo) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <Link href="/blog" className="text-sm text-primary hover:underline">
        ← Blog
      </Link>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">{articulo.titulo}</h1>
      <MarkdownBlog contenido={articulo.contenido} />
    </div>
  );
}
