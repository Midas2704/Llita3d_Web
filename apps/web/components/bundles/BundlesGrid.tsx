"use client";

import PlaceholderImage from "@/components/PlaceholderImage";
import RevealGrid from "@/components/RevealGrid";
import ComprarBundleButton from "@/components/bundles/ComprarBundleButton";
import { ETIQUETAS_DISPONIBILIDAD, disponibilidadTienda } from "@/lib/estadosTienda";
import type { Bundle } from "@/lib/estadosBundles";

const COLORES_DISPONIBILIDAD: Record<ReturnType<typeof disponibilidadTienda>, string> = {
  INMEDIATA: "bg-success/15 text-success",
  ENCARGO: "bg-primary/15 text-primary",
  SIN_STOCK: "bg-destructive/15 text-destructive",
};

export default function BundlesGrid({ bundles, sesionActiva }: { bundles: Bundle[]; sesionActiva: boolean }) {
  if (bundles.length === 0) {
    return <p className="mt-10 text-muted-foreground">Todavía no hay packs publicados.</p>;
  }

  return (
    <RevealGrid className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {bundles.map((b) => {
        const disp = disponibilidadTienda(b);
        return (
          <div
            key={b.id}
            className="overflow-hidden rounded-xl border border-border bg-surface transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/20"
          >
            {b.imagen ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={b.imagen} alt={b.nombre} className="h-44 w-full bg-background object-contain" />
            ) : (
              <PlaceholderImage seed={b.id} label={b.nombre} className="h-44 w-full" />
            )}
            <div className="p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold">{b.nombre}</p>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${COLORES_DISPONIBILIDAD[disp]}`}
                >
                  {ETIQUETAS_DISPONIBILIDAD[disp]}
                </span>
              </div>
              {b.descripcion && <p className="mt-1 text-sm text-muted-foreground">{b.descripcion}</p>}
              <ul className="mt-2 space-y-0.5 text-xs text-muted-foreground">
                {b.items.map((item, i) => (
                  <li key={i}>
                    {item.cantidad > 1 ? `${item.cantidad}x ` : ""}
                    {item.productoNombre}
                  </li>
                ))}
              </ul>
              <p className="mt-2 flex flex-wrap items-center gap-2">
                <span className="text-sm text-muted-foreground line-through">
                  ${b.precioNormal.toLocaleString("es-CL")}
                </span>
                <span className="font-semibold text-primary">${b.precio.toLocaleString("es-CL")}</span>
                {b.ahorro > 0 && (
                  <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-white">
                    Ahorras ${b.ahorro.toLocaleString("es-CL")}
                  </span>
                )}
              </p>
              {disp === "INMEDIATA" && (
                <p className="mt-1 text-xs text-muted-foreground">
                  {b.stock <= 3 ? `Últimas ${b.stock} unidades` : `${b.stock} disponibles`}
                </p>
              )}
              <ComprarBundleButton bundle={b} sesionActiva={sesionActiva} />
            </div>
          </div>
        );
      })}
    </RevealGrid>
  );
}
