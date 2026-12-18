"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowUp, ArrowDown } from "lucide-react";
import { esUrgente, horasRestantesImpresion, type Impresora, type OrdenTaller } from "@/lib/estadosTaller";

function formatearFecha(fecha: string | null): string {
  if (!fecha) return "Sin fecha";
  return new Date(fecha).toLocaleDateString("es-CL", { day: "2-digit", month: "short" });
}

export default function ColaMaquinaPanel({
  impresora,
  ordenesIniciales,
}: {
  impresora: Impresora;
  ordenesIniciales: OrdenTaller[];
}) {
  const router = useRouter();
  const [ordenes, setOrdenes] = useState(ordenesIniciales);
  const [moviendo, setMoviendo] = useState<string | null>(null);

  const enImpresion = ordenes.find((o) => o.estado === "IMPRIMIENDO");
  const horasFaltantes = enImpresion ? horasRestantesImpresion(enImpresion) : null;

  async function mover(id: string, direccion: "arriba" | "abajo") {
    setMoviendo(id);
    try {
      const res = await fetch("/api/admin/taller/cola", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, impresora, direccion }),
      });
      const data = await res.json();
      if (res.ok) {
        setOrdenes(data.cola);
        router.refresh();
      }
    } finally {
      setMoviendo(null);
    }
  }

  return (
    <section className="rounded-xl border border-border p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{impresora}</h2>
        {enImpresion ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-3 py-1 text-xs font-semibold text-primary">
            Imprimiendo
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-surface px-3 py-1 text-xs font-semibold text-muted-foreground">
            Libre
          </span>
        )}
      </div>

      {enImpresion ? (
        <p className="mt-2 rounded-lg bg-surface p-3 text-sm">
          <span className="font-semibold">{enImpresion.productoNombre}</span>
          {enImpresion.pedidoReferencia ? ` · ${enImpresion.pedidoReferencia}` : ""}
          <br />
          <span className="text-muted-foreground">
            {horasFaltantes != null ? `Faltan ~${horasFaltantes.toFixed(1)} h` : "Sin estimación de tiempo restante"}
          </span>
        </p>
      ) : (
        <p className="mt-2 rounded-lg bg-surface p-3 text-sm text-muted-foreground">Sin trabajos en impresión.</p>
      )}

      <ol className="mt-4 space-y-2">
        {ordenes.map((orden, idx) => {
          const urgente = esUrgente(orden);
          return (
            <li
              key={orden.id}
              className={`flex items-center justify-between gap-2 rounded-lg border p-3 text-sm ${
                urgente ? "border-destructive/40 bg-destructive/5" : "border-border"
              }`}
            >
              <Link href={`/admin/taller/${orden.id}`} className="min-w-0 flex-1">
                <p className="truncate font-semibold">
                  {idx + 1}. {orden.productoNombre}
                </p>
                <p className="text-xs text-muted-foreground">
                  {orden.estado === "IMPRIMIENDO" ? "Imprimiendo" : "En cola"} · Entrega: {formatearFecha(orden.fechaEntregaEstimada)}
                  {urgente && <span className="ml-1 font-semibold text-destructive">· Urgente</span>}
                </p>
              </Link>
              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  disabled={idx === 0 || moviendo === orden.id}
                  onClick={() => mover(orden.id, "arriba")}
                  className="rounded-lg border border-border p-1.5 disabled:opacity-30"
                  aria-label="Subir en la cola"
                >
                  <ArrowUp size={14} />
                </button>
                <button
                  type="button"
                  disabled={idx === ordenes.length - 1 || moviendo === orden.id}
                  onClick={() => mover(orden.id, "abajo")}
                  className="rounded-lg border border-border p-1.5 disabled:opacity-30"
                  aria-label="Bajar en la cola"
                >
                  <ArrowDown size={14} />
                </button>
              </div>
            </li>
          );
        })}
        {ordenes.length === 0 && <p className="text-sm text-muted-foreground">Sin órdenes en cola.</p>}
      </ol>
    </section>
  );
}
