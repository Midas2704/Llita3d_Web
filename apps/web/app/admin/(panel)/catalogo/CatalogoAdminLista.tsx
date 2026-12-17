"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import PlaceholderImage from "@/components/PlaceholderImage";
import RevealGrid from "@/components/RevealGrid";
import type { Producto } from "@/data/productos";

export default function CatalogoAdminLista({ productos }: { productos: Producto[] }) {
  const router = useRouter();
  const [eliminando, setEliminando] = useState<string | null>(null);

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

  if (productos.length === 0) {
    return <p className="mt-8 text-neutral-500">Aún no hay productos. Crea el primero.</p>;
  }

  return (
    <RevealGrid className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {productos.map((p) => (
        <div key={p.slug} className="overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-800">
          <PlaceholderImage seed={p.slug} label={p.nombre} className="h-36 w-full" />
          <div className="p-4">
            <p className="font-semibold">{p.nombre}</p>
            <p className="mt-1 text-sm text-neutral-500">
              {p.precioDesde > 0 ? `Desde $${p.precioDesde.toLocaleString("es-CL")}` : "A cotizar"}
            </p>
            <div className="mt-3 flex gap-2">
              <Link
                href={`/admin/catalogo/${p.slug}/editar`}
                className="rounded-full border border-neutral-300 px-3 py-1.5 text-xs font-semibold transition-colors hover:border-sky-600 hover:text-sky-600 dark:border-neutral-700"
              >
                Editar
              </Link>
              <button
                onClick={() => eliminar(p.slug)}
                disabled={eliminando === p.slug}
                className="rounded-full border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:border-red-400 disabled:opacity-50 dark:border-red-900"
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
