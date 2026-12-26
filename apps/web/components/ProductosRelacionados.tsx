import Link from "next/link";
import type { Producto } from "@/lib/catalogo";
import ProductoFoto from "@/components/ProductoFoto";
import RevealGrid from "@/components/RevealGrid";

export default function ProductosRelacionados({ productos }: { productos: Producto[] }) {
  if (productos.length === 0) return null;

  return (
    <div className="mt-16 border-t border-border pt-10">
      <h2 className="text-xl font-bold">También te puede interesar</h2>
      <RevealGrid className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
            <div className="flex flex-1 flex-col p-3">
              <p className="text-sm font-semibold leading-snug group-hover:text-primary">{p.nombre}</p>
              <p className="mt-auto pt-1 text-sm text-muted-foreground">
                {p.precioDesde > 0 ? `Desde $${p.precioDesde.toLocaleString("es-CL")}` : "Cotiza tu proyecto"}
              </p>
            </div>
          </Link>
        ))}
      </RevealGrid>
    </div>
  );
}
