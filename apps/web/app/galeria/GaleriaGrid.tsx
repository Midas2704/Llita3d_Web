"use client";

import { urlImagenUgc, type FotoCliente } from "@/lib/ugcCliente";

export default function GaleriaGrid({ fotos }: { fotos: FotoCliente[] }) {
  if (fotos.length === 0) {
    return (
      <p className="mt-10 text-muted-foreground">
        Todavía no tenemos fotos publicadas. ¡Sé la primera persona en compartir la tuya!
      </p>
    );
  }

  return (
    <div className="mt-10 columns-1 gap-4 sm:columns-2 lg:columns-3">
      {fotos.map((foto) => (
        <div
          key={foto.id}
          className="mb-4 break-inside-avoid overflow-hidden rounded-xl border border-border bg-surface shadow-sm transition-shadow hover:border-primary/40 hover:shadow-lg"
        >
          <img
            src={urlImagenUgc(foto.fotoUrl)}
            alt={foto.descripcion || "Foto compartida por un cliente"}
            loading="lazy"
            decoding="async"
            className="w-full bg-background object-cover"
          />
          {foto.descripcion && (
            <div className="p-3">
              <p className="text-sm text-muted-foreground">{foto.descripcion}</p>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
