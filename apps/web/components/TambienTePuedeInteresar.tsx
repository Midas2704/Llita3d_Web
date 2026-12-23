import Link from "next/link";
import type { Producto } from "@/lib/catalogo";
import ProductoCard from "./ProductoCard";
import RevealGrid from "./RevealGrid";

// Sección final de productos relacionados en /producto/[slug], priorizando
// otros productos de la misma categoría.
export default function TambienTePuedeInteresar({
  productos,
  categoriaNombre,
}: {
  productos: Producto[];
  categoriaNombre?: string;
}) {
  if (productos.length === 0) return null;

  return (
    <section className="mt-16 border-t border-border pt-10">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">También te puede interesar</h2>
        <Link href="/catalogo" className="text-sm font-semibold text-primary hover:underline">
          Ver todo el catálogo
        </Link>
      </div>
      <RevealGrid className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {productos.map((p) => (
          <ProductoCard
            key={p.slug}
            slug={p.slug}
            nombre={p.nombre}
            categoriaSlug={p.categoriaSlug}
            categoriaNombre={categoriaNombre}
            imagenes={p.imagenes}
            precioDesde={p.precioDesde}
            precioOriginal={p.precioOriginal}
            descuentoPct={p.descuentoPct}
          />
        ))}
      </RevealGrid>
    </section>
  );
}
