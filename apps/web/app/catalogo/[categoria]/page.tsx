import Link from "next/link";
import { notFound } from "next/navigation";
import { listarCategoriasPublicas } from "@/lib/catalogoCategorias";
import { listarProductosPorCategoria } from "@/lib/catalogo";
import ProductoCard from "@/components/ProductoCard";
import RevealGrid from "@/components/RevealGrid";
import { claseGridProducto, esCardGrande } from "@/lib/catalogoGrid";

export const dynamic = "force-dynamic";

type Params = { params: { categoria: string } };

export async function generateMetadata({ params }: Params) {
  const categorias = await listarCategoriasPublicas();
  const categoria = categorias.find((c) => c.slug === params.categoria);
  if (!categoria) return { title: "Catálogo" };
  return {
    title: categoria.nombre,
    description: `${categoria.descripcion} Impresión 3D personalizada con Llita.3D.`,
    alternates: { canonical: `/catalogo/${categoria.slug}` },
  };
}

export default async function CategoriaPage({ params }: Params) {
  const categorias = await listarCategoriasPublicas();
  const categoria = categorias.find((c) => c.slug === params.categoria);
  if (!categoria) notFound();

  const productosCategoria = await listarProductosPorCategoria(categoria.slug);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <Link href="/catalogo" className="text-sm text-primary hover:underline">
        ← Volver al catálogo
      </Link>
      <h1 className="mt-4 text-3xl font-bold">{categoria.nombre}</h1>
      <p className="mt-2 text-muted-foreground">{categoria.descripcion}</p>

      <div className="mt-8 flex flex-wrap gap-3">
        {categorias.map((c) => (
          <Link
            key={c.slug}
            href={`/catalogo/${c.slug}`}
            className={`rounded-full border px-4 py-2 text-sm ${
              c.slug === categoria.slug
                ? "border-primary text-primary"
                : "border-border hover:border-primary hover:text-primary"
            }`}
          >
            {c.nombre}
          </Link>
        ))}
      </div>

      {productosCategoria.length === 0 ? (
        <p className="mt-10 text-muted-foreground">
          Aún no hay productos cargados en esta categoría. Puedes igualmente{" "}
          <Link href="/cotizar" className="text-primary hover:underline">
            pedir una cotización
          </Link>
          .
        </p>
      ) : (
        <RevealGrid
          className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
          itemClassName={claseGridProducto}
        >
          {productosCategoria.map((p, i) => (
            <ProductoCard
              key={p.slug}
              slug={p.slug}
              nombre={p.nombre}
              categoriaSlug={p.categoriaSlug}
              categoriaNombre={categoria.nombre}
              imagenes={p.imagenes}
              precioDesde={p.precioDesde}
              precioOriginal={p.precioOriginal}
              descuentoPct={p.descuentoPct}
              grande={esCardGrande(i)}
              esNuevo={p.esNuevo}
              esPopular={p.esPopular}
            />
          ))}
        </RevealGrid>
      )}
    </div>
  );
}
