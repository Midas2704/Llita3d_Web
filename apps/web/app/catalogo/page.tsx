import Link from "next/link";
import { categorias } from "@/data/categorias";
import { listarProductos } from "@/lib/catalogo";
import PlaceholderImage from "@/components/PlaceholderImage";
import RevealGrid from "@/components/RevealGrid";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Catálogo — Llita.3D",
};

export default async function CatalogoPage() {
  const productos = await listarProductos();
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-3xl font-bold">Catálogo</h1>
      <p className="mt-2 text-muted-foreground">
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
            className="group overflow-hidden rounded-xl border border-border bg-surface transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/20"
          >
            <PlaceholderImage seed={p.slug} label={p.nombre} className="h-44 w-full transition-transform duration-500 group-hover:scale-105" />
            <div className="p-4">
              <p className="font-semibold group-hover:text-primary">{p.nombre}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {p.precioDesde > 0 ? `Desde $${p.precioDesde.toLocaleString("es-CL")}` : "Cotiza tu proyecto"}
              </p>
            </div>
          </Link>
        ))}
      </RevealGrid>
    </div>
  );
}
