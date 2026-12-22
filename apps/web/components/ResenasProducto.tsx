import { Star } from "lucide-react";
import type { ResumenProducto } from "@/lib/calificaciones";

function Estrellas({ cantidad }: { cantidad: number }) {
  return (
    <span className="flex items-center gap-0.5 text-warning">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} size={14} fill={i < cantidad ? "currentColor" : "none"} strokeWidth={1.5} />
      ))}
    </span>
  );
}

export default function ResenasProducto({ resumen }: { resumen: ResumenProducto }) {
  if (resumen.total === 0) {
    return (
      <div className="mt-10 border-t border-border pt-8">
        <h2 className="text-lg font-semibold">Reseñas</h2>
        <p className="mt-2 text-sm text-muted-foreground">Todavía no hay reseñas de este producto.</p>
      </div>
    );
  }

  return (
    <div className="mt-10 border-t border-border pt-8">
      <div className="flex items-center gap-3">
        <h2 className="text-lg font-semibold">Reseñas</h2>
        <Estrellas cantidad={Math.round(resumen.promedio)} />
        <span className="text-sm text-muted-foreground">
          {resumen.promedio.toFixed(1)} ({resumen.total} {resumen.total === 1 ? "reseña" : "reseñas"})
        </span>
      </div>

      <div className="mt-4 space-y-3">
        {resumen.resenas.map((resena, i) => (
          <div key={i} className="rounded-lg border border-border bg-surface p-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold">{resena.nombreCliente}</span>
              <Estrellas cantidad={resena.estrellas} />
            </div>
            {resena.comentario && <p className="mt-1.5 text-sm text-muted-foreground">{resena.comentario}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
