"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import type { TierCliente } from "@/lib/clientes";

type NuevoTier = {
  nombre: string;
  descuentoPorcentaje: number;
  descripcion: string;
  colorBadge: string;
  activo: boolean;
  orden: number;
};

const TIER_VACIO: NuevoTier = {
  nombre: "",
  descuentoPorcentaje: 0,
  descripcion: "",
  colorBadge: "#2563EB",
  activo: true,
  orden: 0,
};

export default function TiersAdminLista({ tiersIniciales }: { tiersIniciales: TierCliente[] }) {
  const router = useRouter();
  const [tiers, setTiers] = useState(tiersIniciales);
  const [nuevo, setNuevo] = useState<NuevoTier>(TIER_VACIO);
  const [creando, setCreando] = useState(false);
  const [accionando, setAccionando] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function crear(e: React.FormEvent) {
    e.preventDefault();
    setCreando(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/tiers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nuevo),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos crear el tier.");
        return;
      }
      setTiers((prev) => [...prev, data.tier].sort((a, b) => a.orden - b.orden));
      setNuevo({ ...TIER_VACIO, orden: tiers.length });
      router.refresh();
    } finally {
      setCreando(false);
    }
  }

  async function actualizar(tier: TierCliente, cambios: Partial<NuevoTier>) {
    setAccionando(tier.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/tiers/${tier.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: tier.nombre,
          descuentoPorcentaje: tier.descuentoPorcentaje,
          descripcion: tier.descripcion,
          colorBadge: tier.colorBadge,
          activo: tier.activo,
          orden: tier.orden,
          ...cambios,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setTiers((prev) => prev.map((t) => (t.id === tier.id ? data.tier : t)));
        router.refresh();
      } else {
        setError(data.error ?? "No pudimos actualizar el tier.");
      }
    } finally {
      setAccionando(null);
    }
  }

  async function eliminar(id: string) {
    if (!confirm("¿Eliminar este tier? No se puede si hay clientes asignados.")) return;
    setAccionando(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/tiers/${id}`, { method: "DELETE" });
      if (res.ok) {
        setTiers((prev) => prev.filter((t) => t.id !== id));
        router.refresh();
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "No pudimos eliminar el tier.");
      }
    } finally {
      setAccionando(null);
    }
  }

  return (
    <div className="mt-6 space-y-6">
      {error && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

      <div className="space-y-3">
        {tiers
          .slice()
          .sort((a, b) => a.orden - b.orden)
          .map((tier) => (
            <div
              key={tier.id}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface p-4"
            >
              <span
                className="inline-block h-4 w-4 shrink-0 rounded-full"
                style={{ backgroundColor: tier.colorBadge }}
              />
              <input
                type="text"
                defaultValue={tier.nombre}
                onBlur={(e) => e.target.value !== tier.nombre && actualizar(tier, { nombre: e.target.value })}
                className="w-32 rounded-lg border border-border bg-background px-2 py-1 text-sm font-semibold outline-none focus:border-primary"
              />
              <label className="flex items-center gap-1 text-sm text-muted-foreground">
                %
                <input
                  type="number"
                  min={0}
                  max={100}
                  defaultValue={tier.descuentoPorcentaje}
                  onBlur={(e) =>
                    Number(e.target.value) !== tier.descuentoPorcentaje &&
                    actualizar(tier, { descuentoPorcentaje: Number(e.target.value) })
                  }
                  className="w-16 rounded-lg border border-border bg-background px-2 py-1 text-sm outline-none focus:border-primary"
                />
              </label>
              <input
                type="text"
                defaultValue={tier.descripcion}
                placeholder="Descripción"
                onBlur={(e) =>
                  e.target.value !== tier.descripcion && actualizar(tier, { descripcion: e.target.value })
                }
                className="min-w-[10rem] flex-1 rounded-lg border border-border bg-background px-2 py-1 text-sm outline-none focus:border-primary"
              />
              <input
                type="color"
                defaultValue={tier.colorBadge}
                onBlur={(e) =>
                  e.target.value !== tier.colorBadge && actualizar(tier, { colorBadge: e.target.value })
                }
                className="h-8 w-8 rounded border border-border bg-background"
              />
              <label className="flex items-center gap-1 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={tier.activo}
                  onChange={(e) => actualizar(tier, { activo: e.target.checked })}
                />
                Activo
              </label>
              <button
                type="button"
                disabled={accionando === tier.id}
                onClick={() => eliminar(tier.id)}
                className="ml-auto text-muted-foreground hover:text-destructive disabled:opacity-40"
                aria-label={`Eliminar ${tier.nombre}`}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        {tiers.length === 0 && <p className="text-sm text-muted-foreground">Sin tiers creados todavía.</p>}
      </div>

      <form onSubmit={crear} className="space-y-3 rounded-xl border border-border p-4">
        <h2 className="font-semibold">Nuevo tier</h2>
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            required
            placeholder="Nombre (ej. Oro)"
            value={nuevo.nombre}
            onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })}
            className="w-40 rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
          />
          <input
            type="number"
            min={0}
            max={100}
            placeholder="% descuento"
            value={nuevo.descuentoPorcentaje}
            onChange={(e) => setNuevo({ ...nuevo, descuentoPorcentaje: Number(e.target.value) })}
            className="w-32 rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
          />
          <input
            type="text"
            placeholder="Descripción"
            value={nuevo.descripcion}
            onChange={(e) => setNuevo({ ...nuevo, descripcion: e.target.value })}
            className="min-w-[10rem] flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
          />
          <input
            type="color"
            value={nuevo.colorBadge}
            onChange={(e) => setNuevo({ ...nuevo, colorBadge: e.target.value })}
            className="h-10 w-10 rounded border border-border bg-surface"
          />
        </div>
        <button
          type="submit"
          disabled={creando || nuevo.nombre.trim().length === 0}
          className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
        >
          {creando ? "Creando..." : "Crear tier"}
        </button>
      </form>
    </div>
  );
}
