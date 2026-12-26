import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { urlImagenUgc, type FotoCliente } from "@/lib/ugcCliente";

export default function GaleriaClientesStrip({ fotos }: { fotos: FotoCliente[] }) {
  if (fotos.length < 3) return null;

  return (
    <section className="mx-auto max-w-6xl px-4 py-16">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Nuestros clientes en acción</h2>
        <Link href="/galeria" className="text-sm font-semibold text-primary hover:underline">
          Ver galería completa
        </Link>
      </div>
      <p className="mt-2 text-muted-foreground">Fotos reales que nos comparten nuestros propios clientes.</p>

      <div className="mt-6 flex gap-4 overflow-x-auto pb-2">
        {fotos.slice(0, 6).map((foto) => (
          <Link
            key={foto.id}
            href="/galeria"
            className="group block w-48 shrink-0 overflow-hidden rounded-xl border border-border bg-surface transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/20"
          >
            <img
              src={urlImagenUgc(foto.fotoUrl)}
              alt={foto.descripcion || "Foto compartida por un cliente"}
              loading="lazy"
              decoding="async"
              className="h-48 w-48 bg-background object-cover transition-transform duration-500 group-hover:scale-105"
            />
          </Link>
        ))}
        <Link
          href="/galeria"
          className="group flex w-48 shrink-0 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border text-sm font-semibold text-primary transition-colors hover:border-primary"
        >
          Ver más
          <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
