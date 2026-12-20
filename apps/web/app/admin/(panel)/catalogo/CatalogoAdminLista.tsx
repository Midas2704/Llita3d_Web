"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import ProductoFoto from "@/components/ProductoFoto";
import RevealGrid from "@/components/RevealGrid";
import type { Producto } from "@/data/productos";

export default function CatalogoAdminLista({ productos }: { productos: Producto[] }) {
  const router = useRouter();
  const [eliminando, setEliminando] = useState<string | null>(null);
  const [cambiandoDestacado, setCambiandoDestacado] = useState<string | null>(null);
  const [cambiandoVisible, setCambiandoVisible] = useState<string | null>(null);

  async function eliminar(slug: string) {
    if (!confirm("¿Eliminar este producto del catálogo?")) return;
    setEliminando(slug);
    try {
      await fetch(`/api/admin/catalogo/${slug}`, { method: "DELETE" });
      router.refresh();
    } finally {
      setEliminando(null);
    }
  }

  async function alternarDestacado(slug: string, destacado: boolean) {
    setCambiandoDestacado(slug);
    try {
      await fetch(`/api/admin/catalogo/${slug}/destacado`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ destacado }),
      });
      router.refresh();
    } finally {
      setCambiandoDestacado(null);
    }
  }

  async function alternarVisible(slug: string, visible: boolean) {
    setCambiandoVisible(slug);
    try {
      await fetch(`/api/admin/catalogo/${slug}/visible`, {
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
    return <p className="mt-8 text-muted-foreground">Aún no hay productos. Crea el primero.</p>;
  }

  return (
    <RevealGrid className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {productos.map((p) => (
        <div key={p.slug} className="overflow-hidden rounded-xl border border-border">
          <ProductoFoto imagenes={p.imagenes} seed={p.slug} label={p.nombre} className="h-36 w-full" />
          <div className="p-4">
            <p className="font-semibold">{p.nombre}</p>
            {p.descuentoPct ? (
              <p className="mt-1 flex items-center gap-2 text-sm">
                <span className="text-muted-foreground line-through">
                  ${(p.precioOriginal ?? 0).toLocaleString("es-CL")}
                </span>
                <span className="font-semibold text-primary">
                  Desde ${p.precioDesde.toLocaleString("es-CL")}
                </span>
                <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-white">
                  -{p.descuentoPct}%
                </span>
              </p>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">
                {p.precioDesde > 0 ? `Desde $${p.precioDesde.toLocaleString("es-CL")}` : "A cotizar"}
              </p>
            )}
            <label className="mt-3 flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={p.destacado ?? false}
                disabled={cambiandoDestacado === p.slug}
                onChange={(e) => alternarDestacado(p.slug, e.target.checked)}
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary/30"
              />
              Mostrar en home
            </label>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={cambiandoVisible === p.slug}
                onClick={() => alternarVisible(p.slug, !(p.visible ?? true))}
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
                href={`/admin/catalogo/${p.slug}/editar`}
                className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold transition-colors hover:border-primary hover:text-primary"
              >
                Editar
              </Link>
              <button
                onClick={() => eliminar(p.slug)}
                disabled={eliminando === p.slug}
                className="rounded-full border border-destructive/30 px-3 py-1.5 text-xs font-semibold text-destructive transition-colors hover:border-destructive/50 disabled:opacity-50"
              >
                {eliminando === p.slug ? "Eliminando..." : "Eliminar"}
              </button>
            </div>
          </div>
        </div>
      ))}
    </RevealGrid>
  );
}
