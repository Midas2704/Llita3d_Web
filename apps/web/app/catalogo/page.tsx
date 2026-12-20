import Link from "next/link";
import { categorias } from "@/data/categorias";
import { listarProductosPublico } from "@/lib/catalogo";
import ProductoFoto from "@/components/ProductoFoto";
import RevealGrid from "@/components/RevealGrid";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Catálogo",
  description:
    "Catálogo de impresión 3D de Llita.3D: medallas, trofeos, llaveros, pins y más, personalizables por color, tamaño y diseño.",
  alternates: { canonical: "/catalogo" },
};

export default async function CatalogoPage() {
  const productos = await listarProductosPublico();
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        Catálogo
      </span>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Explora nuestro catálogo</h1>
      <p className="mt-4 text-muted-foreground">
        Explora nuestros productos por categoría. Todos son personalizables.
      </p>

      {/* RF-WEB-CAT-001..009: filtro por categoría */}
      <div className="mt-6 flex flex-wrap gap-3">
        {categorias.map((c) => (
          <Link
            key={c.slug}
            href={`/catalogo/${c.slug}`}
            className="rounded-full border border-border px-4 py-2 text-sm hover:border-primary hover:text-primary"
          >
            {c.nombre}
          </Link>
        ))}
      </div>

      <RevealGrid className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {productos.map((p) => (
          <Link
            key={p.slug}
            href={`/producto/${p.slug}`}
            className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/20"
          >
            <ProductoFoto
              imagenes={p.imagenes}
              seed={p.slug}
              label={p.nombre}
              className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-105"
            />
            <div className="flex flex-1 flex-col p-4">
              <p className="font-semibold leading-snug group-hover:text-primary">{p.nombre}</p>
              <div className="mt-auto pt-2">
                {p.descuentoPct ? (
                  <p className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-muted-foreground line-through">
                      ${(p.precioOriginal ?? 0).toLocaleString("es-CL")}
                    </span>
                    <span className="font-semibold text-primary">
                      Desde ${p.precioDesde.toLocaleString("es-CL")}
                    </span>
                    <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-white">
                      -{p.descuentoPct}%
                    </span>
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {p.precioDesde > 0 ? `Desde $${p.precioDesde.toLocaleString("es-CL")}` : "Cotiza tu proyecto"}
                  </p>
                )}
              </div>
            </div>
          </Link>
        ))}
      </RevealGrid>
    </div>
  );
}
