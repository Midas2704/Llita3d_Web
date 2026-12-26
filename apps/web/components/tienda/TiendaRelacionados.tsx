import Link from "next/link";
import PlaceholderImage from "@/components/PlaceholderImage";
import RevealGrid from "@/components/RevealGrid";
import type { ProductoTienda } from "@/lib/estadosTienda";

export default function TiendaRelacionados({ productos }: { productos: ProductoTienda[] }) {
  if (productos.length === 0) return null;

  return (
    <div className="mt-16 border-t border-border pt-10">
      <h2 className="text-xl font-bold">También te puede interesar</h2>
      <RevealGrid className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {productos.map((p) => (
          <Link
            key={p.id}
            href={`/tienda/${p.id}`}
            className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/20"
          >
            {p.imagen ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={p.imagen}
                alt={p.nombre}
                loading="lazy"
                decoding="async"
                className="aspect-[4/3] w-full bg-background object-contain transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <PlaceholderImage seed={p.id} label={p.nombre} className="aspect-[4/3] w-full" />
            )}
            <div className="flex flex-1 flex-col p-3">
              <p className="text-sm font-semibold leading-snug group-hover:text-primary">{p.nombre}</p>
              <p className="mt-auto pt-1 text-sm text-muted-foreground">${p.precio.toLocaleString("es-CL")}</p>
            </div>
          </Link>
        ))}
      </RevealGrid>
    </div>
  );
}
