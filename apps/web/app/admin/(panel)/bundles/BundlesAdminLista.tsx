"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import RevealGrid from "@/components/RevealGrid";
import PlaceholderImage from "@/components/PlaceholderImage";
import { ETIQUETAS_ESTADO_BUNDLE, type Bundle } from "@/lib/estadosBundles";

const COLORES_ESTADO: Record<Bundle["estado"], string> = {
  DISPONIBLE: "bg-success/15 text-success",
  AGOTADO: "bg-destructive/15 text-destructive",
  EN_PRODUCCION: "bg-warning/15 text-warning",
  PROXIMAMENTE: "bg-surface-elevated text-foreground/90",
};

export default function BundlesAdminLista({ bundles }: { bundles: Bundle[] }) {
  const router = useRouter();
  const [eliminando, setEliminando] = useState<string | null>(null);
  const [cambiandoVisible, setCambiandoVisible] = useState<string | null>(null);
  const [guardandoStock, setGuardandoStock] = useState<string | null>(null);
  const [stockLocal, setStockLocal] = useState<Record<string, string>>({});

  function stockDe(b: Bundle) {
    return stockLocal[b.id] ?? String(b.stock);
  }

  async function guardarStock(id: string) {
    const valor = Number(stockLocal[id]);
    if (!Number.isInteger(valor) || valor < 0) return;
    setGuardandoStock(id);
    try {
      await fetch(`/api/admin/bundles/${id}/stock`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stock: valor }),
      });
      router.refresh();
    } finally {
      setGuardandoStock(null);
    }
  }

  async function eliminar(id: string) {
    if (!confirm("¿Eliminar este pack?")) return;
    setEliminando(id);
    try {
      await fetch(`/api/admin/bundles/${id}`, { method: "DELETE" });
      router.refresh();
    } finally {
      setEliminando(null);
    }
  }

  async function alternarVisible(id: string, visible: boolean) {
    setCambiandoVisible(id);
    try {
      await fetch(`/api/admin/bundles/${id}/visible`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visible }),
      });
      router.refresh();
    } finally {
      setCambiandoVisible(null);
    }
  }

  if (bundles.length === 0) {
    return <p className="mt-8 text-muted-foreground">Aún no hay packs. Crea el primero.</p>;
  }

  return (
    <RevealGrid className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {bundles.map((b) => (
        <div key={b.id} className="overflow-hidden rounded-xl border border-border">
          {b.imagen ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={b.imagen} alt={b.nombre} className="h-36 w-full bg-background object-contain" />
          ) : (
            <PlaceholderImage seed={b.id} label={b.nombre} className="h-36 w-full" />
          )}
          <div className="p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="font-semibold">{b.nombre}</p>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${COLORES_ESTADO[b.estado]}`}>
                {ETIQUETAS_ESTADO_BUNDLE[b.estado]}
              </span>
            </div>
            <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
              {b.items.map((item, i) => (
                <li key={i}>
                  {item.cantidad > 1 ? `${item.cantidad}x ` : ""}
                  {item.productoNombre}
                </li>
              ))}
            </ul>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted-foreground line-through">
                ${b.precioNormal.toLocaleString("es-CL")}
              </span>
              <span className="font-semibold text-primary">${b.precio.toLocaleString("es-CL")}</span>
              {b.ahorro > 0 && (
                <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-white">
                  Ahorra ${b.ahorro.toLocaleString("es-CL")}
                </span>
              )}
            </p>
            <div className="mt-2 flex items-center gap-2 text-sm">
              <label htmlFor={`stock-${b.id}`} className="text-muted-foreground">
                Stock
              </label>
              <input
                id={`stock-${b.id}`}
                type="number"
                min={0}
                value={stockDe(b)}
                onChange={(e) => setStockLocal((prev) => ({ ...prev, [b.id]: e.target.value }))}
                onBlur={() => stockDe(b) !== String(b.stock) && guardarStock(b.id)}
                className="w-20 rounded-lg border border-border bg-surface px-2 py-1 outline-none focus:border-primary"
              />
              {guardandoStock === b.id && <span className="text-xs text-muted-foreground">Guardando...</span>}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={cambiandoVisible === b.id}
                onClick={() => alternarVisible(b.id, !b.visible)}
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                  b.visible ? "border-primary/30 text-primary" : "border-border text-muted-foreground"
                }`}
              >
                {b.visible ? <Eye size={14} aria-hidden /> : <EyeOff size={14} aria-hidden />}
                {b.visible ? "Visible" : "Oculto"}
              </button>
              <Link
                href={`/admin/bundles/${b.id}/editar`}
                className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold transition-colors hover:border-primary hover:text-primary"
              >
                Editar
              </Link>
              <button
                onClick={() => eliminar(b.id)}
                disabled={eliminando === b.id}
                className="rounded-full border border-destructive/30 px-3 py-1.5 text-xs font-semibold text-destructive transition-colors hover:border-destructive/50 disabled:opacity-50"
              >
                {eliminando === b.id ? "Eliminando..." : "Eliminar"}
              </button>
            </div>
          </div>
        </div>
      ))}
    </RevealGrid>
  );
}
