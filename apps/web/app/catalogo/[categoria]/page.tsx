import Link from "next/link";
import { notFound } from "next/navigation";
import { categorias, getCategoria } from "@/data/categorias";
import { getProductosPorCategoria } from "@/data/productos";
import PlaceholderImage from "@/components/PlaceholderImage";
import MotionCardLink from "@/components/MotionCardLink";
import FadeIn from "@/components/FadeIn";

export function generateStaticParams() {
  return categorias.map((c) => ({ categoria: c.slug }));
}

type Params = { params: { categoria: string } };

export function generateMetadata({ params }: Params) {
  const categoria = getCategoria(params.categoria);
  return { title: categoria ? `${categoria.nombre} — Llita.3D` : "Catálogo — Llita.3D" };
}

export default function CategoriaPage({ params }: Params) {
  const categoria = getCategoria(params.categoria);
  if (!categoria) notFound();

  const productosCategoria = getProductosPorCategoria(categoria.slug);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <Link href="/catalogo" className="text-sm text-sky-600 hover:underline">
        ← Volver al catálogo
      </Link>
      <h1 className="mt-4 text-3xl font-bold">{categoria.nombre}</h1>
      <p className="mt-2 text-neutral-600 dark:text-neutral-400">{categoria.descripcion}</p>

      <div className="mt-8 flex flex-wrap gap-3">
        {categorias.map((c) => (
          <Link
            key={c.slug}
            href={`/catalogo/${c.slug}`}
            className={`rounded-full border px-4 py-2 text-sm ${
              c.slug === categoria.slug
                ? "border-sky-600 text-sky-600"
                : "border-neutral-300 hover:border-sky-600 hover:text-sky-600 dark:border-neutral-700"
            }`}
          >
            {c.nombre}
          </Link>
        ))}
      </div>

      {productosCategoria.length === 0 ? (
        <p className="mt-10 text-neutral-500">
          Aún no hay productos cargados en esta categoría. Puedes igualmente{" "}
          <Link href="/cotizar" className="text-sky-600 hover:underline">
            pedir una cotización
          </Link>
          .
        </p>
      ) : (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {productosCategoria.map((p, i) => (
            <FadeIn key={p.slug} delay={(i % 6) * 0.06}>
              <MotionCardLink href={`/producto/${p.slug}`}>
                <PlaceholderImage seed={p.slug} label={p.nombre} className="h-44 w-full" />
                <div className="p-4">
                  <p className="font-semibold group-hover:text-sky-600">{p.nombre}</p>
                  <p className="mt-1 text-sm text-neutral-500">
                    {p.precioDesde > 0 ? `Desde $${p.precioDesde.toLocaleString("es-CL")}` : "Cotiza tu proyecto"}
                  </p>
                </div>
              </MotionCardLink>
            </FadeIn>
          ))}
        </div>
      )}
    </div>
  );
}
