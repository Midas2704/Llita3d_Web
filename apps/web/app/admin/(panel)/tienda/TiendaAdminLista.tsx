"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import RevealGrid from "@/components/RevealGrid";
import PlaceholderImage from "@/components/PlaceholderImage";
import { ETIQUETAS_ESTADO_TIENDA, type ProductoTienda } from "@/lib/estadosTienda";

const COLORES_ESTADO: Record<ProductoTienda["estado"], string> = {
  DISPONIBLE: "bg-success/15 text-success",
  AGOTADO: "bg-destructive/15 text-destructive",
  EN_PRODUCCION: "bg-warning/15 text-warning",
  PROXIMAMENTE: "bg-surface-elevated text-foreground/90",
};

export default function TiendaAdminLista({ productos }: { productos: ProductoTienda[] }) {
  const router = useRouter();
  const [eliminando, setEliminando] = useState<string | null>(null);
  const [cambiandoVisible, setCambiandoVisible] = useState<string | null>(null);
  const [guardandoStock, setGuardandoStock] = useState<string | null>(null);
  const [stockLocal, setStockLocal] = useState<Record<string, string>>({});

  function stockDe(p: ProductoTienda) {
    return stockLocal[p.id] ?? String(p.stock);
  }

  async function guardarStock(id: string) {
    const valor = Number(stockLocal[id]);
    if (!Number.isInteger(valor) || valor < 0) return;
    setGuardandoStock(id);
    try {
      await fetch(`/api/admin/tienda/${id}/stock`, {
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
    if (!confirm("¿Eliminar este producto de la tienda?")) return;
    setEliminando(id);
    try {
      await fetch(`/api/admin/tienda/${id}`, { method: "DELETE" });
      router.refresh();
    } finally {
      setEliminando(null);
    }
  }

  async function alternarVisible(id: string, visible: boolean) {
    setCambiandoVisible(id);
    try {
      await fetch(`/api/admin/tienda/${id}/visible`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visible }),
      });
      router.refresh();
    } finally {
      setCambiandoVisible(null);
    }
  }

  if (productos.length === 0) {
    return <p className="mt-8 text-muted-foreground">Aún no hay productos en la tienda. Sube el primero.</p>;
  }

  return (
    <RevealGrid className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {productos.map((p) => (
        <div key={p.id} className="overflow-hidden rounded-xl border border-border">
          {p.imagen ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.imagen} alt={p.nombre} className="h-36 w-full bg-background object-contain" />
          ) : (
            <PlaceholderImage seed={p.id} label={p.nombre} className="h-36 w-full" />
          )}
          <div className="p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="font-semibold">{p.nombre}</p>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${COLORES_ESTADO[p.estado]}`}>
                {ETIQUETAS_ESTADO_TIENDA[p.estado]}
              </span>
            </div>
            {p.descuentoPct ? (
              <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                <span className="text-muted-foreground line-through">
                  ${(p.precioOriginal ?? 0).toLocaleString("es-CL")}
                </span>
                <span className="font-semibold text-primary">${p.precio.toLocaleString("es-CL")}</span>
                <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-white">
                  -{p.descuentoPct}%
                </span>
              </p>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">${p.precio.toLocaleString("es-CL")}</p>
            )}
            <div className="mt-2 flex items-center gap-2 text-sm">
              <label htmlFor={`stock-${p.id}`} className="text-muted-foreground">
                Stock
              </label>
              <input
                id={`stock-${p.id}`}
                type="number"
                min={0}
                value={stockDe(p)}
                onChange={(e) => setStockLocal((prev) => ({ ...prev, [p.id]: e.target.value }))}
                onBlur={() => stockDe(p) !== String(p.stock) && guardarStock(p.id)}
                className="w-20 rounded-lg border border-border bg-surface px-2 py-1 outline-none focus:border-primary"
              />
              {guardandoStock === p.id && <span className="text-xs text-muted-foreground">Guardando...</span>}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={cambiandoVisible === p.id}
                onClick={() => alternarVisible(p.id, !(p.visible ?? true))}
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                  (p.visible ?? true)
                    ? "border-primary/30 text-primary"
                    : "border-border text-muted-foreground"
                }`}
              >
                {(p.visible ?? true) ? <Eye size={14} aria-hidden /> : <EyeOff size={14} aria-hidden />}
                {(p.visible ?? true) ? "Visible" : "Oculto"}
              </button>
              <Link
                href={`/admin/tienda/${p.id}/editar`}
                className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold transition-colors hover:border-primary hover:text-primary"
              >
                Editar
              </Link>
              <button
                onClick={() => eliminar(p.id)}
                disabled={eliminando === p.id}
                className="rounded-full border border-destructive/30 px-3 py-1.5 text-xs font-semibold text-destructive transition-colors hover:border-destructive/50 disabled:opacity-50"
              >
                {eliminando === p.id ? "Eliminando..." : "Eliminar"}
              </button>
            </div>
          </div>
        </div>
      ))}
    </RevealGrid>
  );
}
