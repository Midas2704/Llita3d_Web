"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import type { DescuentoVolumen } from "@/lib/descuentosVolumen";

export default function DescuentosVolumenAdminLista({
  tramosIniciales,
}: {
  tramosIniciales: DescuentoVolumen[];
}) {
  const router = useRouter();
  const [tramos, setTramos] = useState(
    [...tramosIniciales].sort((a, b) => a.cantidadMinima - b.cantidadMinima),
  );
  const [guardando, setGuardando] = useState<string | null>(null);
  const [nuevo, setNuevo] = useState({ cantidadMinima: "", porcentaje: "" });

  async function crear(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/configuracion/descuentos-volumen", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cantidadMinima: Number(nuevo.cantidadMinima),
        porcentaje: Number(nuevo.porcentaje),
        activo: true,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setTramos((prev) => [...prev, data.tramo].sort((a, b) => a.cantidadMinima - b.cantidadMinima));
      setNuevo({ cantidadMinima: "", porcentaje: "" });
      router.refresh();
    }
  }

  async function actualizar(tramo: DescuentoVolumen, cambios: Partial<DescuentoVolumen>) {
    setGuardando(tramo.id);
    const actualizado = { ...tramo, ...cambios };
    try {
      const res = await fetch(`/api/admin/configuracion/descuentos-volumen/${tramo.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cantidadMinima: actualizado.cantidadMinima,
          porcentaje: actualizado.porcentaje,
          activo: actualizado.activo,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setTramos((prev) => prev.map((t) => (t.id === tramo.id ? data.tramo : t)));
        router.refresh();
      }
    } finally {
      setGuardando(null);
    }
  }

  async function eliminar(id: string) {
    if (!confirm("¿Eliminar este tramo?")) return;
    const res = await fetch(`/api/admin/configuracion/descuentos-volumen/${id}`, { method: "DELETE" });
    if (res.ok) {
      setTramos((prev) => prev.filter((t) => t.id !== id));
      router.refresh();
    }
  }

  return (
    <div className="mt-6 space-y-4">
      <div className="space-y-2">
        {tramos.map((tramo) => (
          <div
            key={tramo.id}
            className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface p-3"
          >
            <span className="text-sm">Desde</span>
            <input
              type="number"
              min={1}
              defaultValue={tramo.cantidadMinima}
              onBlur={(e) => actualizar(tramo, { cantidadMinima: Number(e.target.value) })}
              className="w-20 rounded-lg border border-border bg-surface-elevated px-2 py-1 text-sm"
            />
            <span className="text-sm">unidades →</span>
            <input
              type="number"
              min={0}
              max={100}
              defaultValue={tramo.porcentaje}
              onBlur={(e) => actualizar(tramo, { porcentaje: Number(e.target.value) })}
              className="w-16 rounded-lg border border-border bg-surface-elevated px-2 py-1 text-sm"
            />
            <span className="text-sm">% dcto.</span>
            <label className="ml-auto flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={tramo.activo}
                disabled={guardando === tramo.id}
                onChange={(e) => actualizar(tramo, { activo: e.target.checked })}
              />
              Activo
            </label>
            <button
              type="button"
              onClick={() => eliminar(tramo.id)}
              className="rounded-full border border-border p-1.5 text-destructive hover:border-destructive"
              aria-label="Eliminar"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
        {tramos.length === 0 && <p className="text-sm text-muted-foreground">Sin tramos configurados.</p>}
      </div>

      <form onSubmit={crear} className="flex flex-wrap items-end gap-3 rounded-xl border border-border p-4">
        <label className="text-sm font-medium">
          Desde (unidades)
          <input
            required
            type="number"
            min={1}
            value={nuevo.cantidadMinima}
            onChange={(e) => setNuevo((f) => ({ ...f, cantidadMinima: e.target.value }))}
            className="mt-1 block w-28 rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
          />
        </label>
        <label className="text-sm font-medium">
          % descuento
          <input
            required
            type="number"
            min={0}
            max={100}
            value={nuevo.porcentaje}
            onChange={(e) => setNuevo((f) => ({ ...f, porcentaje: e.target.value }))}
            className="mt-1 block w-24 rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
          />
        </label>
        <button
          type="submit"
          className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
        >
          Agregar tramo
        </button>
      </form>
    </div>
  );
}
