import Link from "next/link";
import { urlImagenPortafolio, type TrabajoPortafolio } from "@/lib/portafolioCliente";
import RevealGrid from "@/components/RevealGrid";

export default function PortafolioRelacionados({ trabajos }: { trabajos: TrabajoPortafolio[] }) {
  if (trabajos.length === 0) return null;

  return (
    <div className="mt-16 border-t border-border pt-10">
      <h2 className="text-xl font-bold">También te puede interesar</h2>
      <RevealGrid className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {trabajos.map((t) => (
          <Link
            key={t.id}
            href={`/portafolio/${t.id}`}
            className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/20"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={urlImagenPortafolio(t.imagenUrl)}
              alt={t.titulo}
              loading="lazy"
              decoding="async"
              className="aspect-[4/3] w-full bg-surface-elevated object-contain transition-transform duration-500 group-hover:scale-105"
            />
            <div className="flex flex-1 flex-col p-3">
              <p className="text-sm font-semibold leading-snug group-hover:text-primary">{t.titulo}</p>
              <p className="mt-auto pt-1 text-xs uppercase tracking-wide text-muted-foreground">
                {t.categoria}
              </p>
            </div>
          </Link>
        ))}
      </RevealGrid>
    </div>
  );
}
