"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import type { NuevaTarifaBase, TarifaBase } from "@/lib/tarifasTypes";

type Estado = { tipo: "idle" } | { tipo: "error"; mensaje: string };

const TARIFA_VACIA: NuevaTarifaBase = {
  categoria: "",
  descripcion: "",
  precioMin: 0,
  precioMax: 0,
  cantidadMin: null,
  cantidadMax: null,
  unidad: "",
  condicion: "",
  activa: true,
};

export default function TarifasAdminLista({ tarifasIniciales }: { tarifasIniciales: TarifaBase[] }) {
  const router = useRouter();
  const [tarifas, setTarifas] = useState(tarifasIniciales);
  const [estado, setEstado] = useState<Estado>({ tipo: "idle" });
  const [creando, setCreando] = useState(false);
  const [accionando, setAccionando] = useState<string | null>(null);
  const [nuevaTarifa, setNuevaTarifa] = useState<NuevaTarifaBase>(TARIFA_VACIA);
  const [filtroCategoria, setFiltroCategoria] = useState("");

  const categoriasExistentes = Array.from(new Set(tarifas.map((t) => t.categoria))).sort();
  const tarifasFiltradas = filtroCategoria
    ? tarifas.filter((t) => t.categoria === filtroCategoria)
    : tarifas;

  async function crear(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCreando(true);
    setEstado({ tipo: "idle" });
    try {
      const res = await fetch("/api/admin/tarifas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nuevaTarifa),
      });
      const data = await res.json();
      if (!res.ok) {
        setEstado({ tipo: "error", mensaje: data.error ?? "No se pudo crear la tarifa." });
        return;
      }
      setTarifas((prev) => [...prev, data.tarifa].sort((a, b) => a.orden - b.orden));
      setNuevaTarifa(TARIFA_VACIA);
      router.refresh();
    } finally {
      setCreando(false);
    }
  }

  async function actualizar(id: string, datos: Partial<NuevaTarifaBase>) {
    setAccionando(id);
    setEstado({ tipo: "idle" });
    try {
      const res = await fetch(`/api/admin/tarifas/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      });
      const data = await res.json();
      if (res.ok) {
        setTarifas((prev) => prev.map((t) => (t.id === id ? data.tarifa : t)));
        router.refresh();
      } else {
        setEstado({ tipo: "error", mensaje: data.error ?? "No se pudo actualizar la tarifa." });
      }
    } finally {
      setAccionando(null);
    }
  }

  async function eliminar(id: string) {
    if (!confirm("¿Eliminar esta tarifa? Esta acción no se puede deshacer.")) return;
    setAccionando(id);
    try {
      const res = await fetch(`/api/admin/tarifas/${id}`, { method: "DELETE" });
      if (res.ok) {
        setTarifas((prev) => prev.filter((t) => t.id !== id));
        router.refresh();
      }
    } finally {
      setAccionando(null);
    }
  }

  async function mover(idx: number, direccion: "arriba" | "abajo") {
    const destino = direccion === "arriba" ? idx - 1 : idx + 1;
    if (destino < 0 || destino >= tarifasFiltradas.length) return;

    const copia = [...tarifasFiltradas];
    [copia[idx], copia[destino]] = [copia[destino], copia[idx]];

    const items = copia.map((t, i) => ({ id: t.id, orden: i }));
    setAccionando(copia[idx].id);
    try {
      const res = await fetch("/api/admin/tarifas/orden", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const data = await res.json();
      if (res.ok) {
        setTarifas(data.tarifas);
        router.refresh();
      }
    } finally {
      setAccionando(null);
    }
  }

  return (
    <div>
      <form
        onSubmit={crear}
        className="mt-6 grid gap-4 rounded-xl border border-border p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="sm:col-span-2 lg:col-span-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Nueva tarifa
          </h2>
        </div>
        <label className="text-sm">
          Categoría
          <input
            required
            maxLength={80}
            list="categorias-tarifas"
            placeholder="Ej: PLA, Miniatura..."
            value={nuevaTarifa.categoria}
            onChange={(e) => setNuevaTarifa((p) => ({ ...p, categoria: e.target.value }))}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <datalist id="categorias-tarifas">
            {categoriasExistentes.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>
        <label className="text-sm">
          Unidad
          <input
            required
            maxLength={40}
            placeholder="Ej: gramos, pieza, hora..."
            value={nuevaTarifa.unidad}
            onChange={(e) => setNuevaTarifa((p) => ({ ...p, unidad: e.target.value }))}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm">
          Precio mín. (CLP)
          <input
            type="number"
            min={0}
            required
            value={nuevaTarifa.precioMin}
            onChange={(e) => setNuevaTarifa((p) => ({ ...p, precioMin: Number(e.target.value) }))}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm">
          Precio máx. (CLP)
          <input
            type="number"
            min={0}
            required
            value={nuevaTarifa.precioMax}
            onChange={(e) => setNuevaTarifa((p) => ({ ...p, precioMax: Number(e.target.value) }))}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm">
          Cantidad mín. (opcional)
          <input
            type="number"
            min={0}
            value={nuevaTarifa.cantidadMin ?? ""}
            onChange={(e) =>
              setNuevaTarifa((p) => ({ ...p, cantidadMin: e.target.value ? Number(e.target.value) : null }))
            }
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm">
          Cantidad máx. (opcional)
          <input
            type="number"
            min={0}
            value={nuevaTarifa.cantidadMax ?? ""}
            onChange={(e) =>
              setNuevaTarifa((p) => ({ ...p, cantidadMax: e.target.value ? Number(e.target.value) : null }))
            }
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm sm:col-span-2 lg:col-span-2">
          Condición especial (opcional)
          <input
            maxLength={2000}
            placeholder="Ej: pedido express +50%, más de 10 unidades -10%..."
            value={nuevaTarifa.condicion}
            onChange={(e) => setNuevaTarifa((p) => ({ ...p, condicion: e.target.value }))}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm sm:col-span-2 lg:col-span-4">
          Descripción (opcional)
          <textarea
            maxLength={2000}
            rows={2}
            value={nuevaTarifa.descripcion}
            onChange={(e) => setNuevaTarifa((p) => ({ ...p, descripcion: e.target.value }))}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="flex items-center gap-2 self-end text-sm">
          <input
            type="checkbox"
            checked={nuevaTarifa.activa}
            onChange={(e) => setNuevaTarifa((p) => ({ ...p, activa: e.target.checked }))}
            className="h-4 w-4"
          />
          Activa (visible en /tarifas)
        </label>
        {estado.tipo === "error" && (
          <p className="text-sm text-destructive sm:col-span-2 lg:col-span-4">{estado.mensaje}</p>
        )}
        <div className="sm:col-span-2 lg:col-span-4">
          <button
            type="submit"
            disabled={creando}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
          >
            <Plus size={16} aria-hidden />
            {creando ? "Creando..." : "Crear tarifa"}
          </button>
        </div>
      </form>

      {categoriasExistentes.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFiltroCategoria("")}
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${
              filtroCategoria === "" ? "border-primary/30 text-primary" : "border-border text-muted-foreground"
            }`}
          >
            Todas
          </button>
          {categoriasExistentes.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setFiltroCategoria(c)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                filtroCategoria === c ? "border-primary/30 text-primary" : "border-border text-muted-foreground"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      <div className="mt-6 space-y-3">
        {tarifasFiltradas.map((tarifa, idx) => (
          <div key={tarifa.id} className="flex flex-col gap-3 rounded-xl border border-border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                defaultValue={tarifa.categoria}
                onBlur={(e) => {
                  if (e.target.value.trim() && e.target.value !== tarifa.categoria) {
                    actualizar(tarifa.id, { categoria: e.target.value.trim() });
                  }
                }}
                className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-sm font-semibold hover:border-border focus:border-border focus:outline-none"
                aria-label="Categoría"
              />
              <span className="rounded-full bg-surface px-2 py-0.5 text-xs uppercase tracking-wide text-muted-foreground">
                {tarifa.unidad}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="text-xs text-muted-foreground">
                Precio mín.
                <input
                  type="number"
                  min={0}
                  defaultValue={tarifa.precioMin}
                  onBlur={(e) => {
                    const valor = Number(e.target.value);
                    if (!Number.isNaN(valor) && valor !== tarifa.precioMin) {
                      actualizar(tarifa.id, { precioMin: valor });
                    }
                  }}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
                />
              </label>
              <label className="text-xs text-muted-foreground">
                Precio máx.
                <input
                  type="number"
                  min={0}
                  defaultValue={tarifa.precioMax}
                  onBlur={(e) => {
                    const valor = Number(e.target.value);
                    if (!Number.isNaN(valor) && valor !== tarifa.precioMax) {
                      actualizar(tarifa.id, { precioMax: valor });
                    }
                  }}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
                />
              </label>
              <label className="text-xs text-muted-foreground">
                Cantidad mín.
                <input
                  type="number"
                  min={0}
                  defaultValue={tarifa.cantidadMin ?? ""}
                  onBlur={(e) => {
                    const valor = e.target.value ? Number(e.target.value) : null;
                    if (valor !== tarifa.cantidadMin) {
                      actualizar(tarifa.id, { cantidadMin: valor });
                    }
                  }}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
                />
              </label>
              <label className="text-xs text-muted-foreground">
                Cantidad máx.
                <input
                  type="number"
                  min={0}
                  defaultValue={tarifa.cantidadMax ?? ""}
                  onBlur={(e) => {
                    const valor = e.target.value ? Number(e.target.value) : null;
                    if (valor !== tarifa.cantidadMax) {
                      actualizar(tarifa.id, { cantidadMax: valor });
                    }
                  }}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
                />
              </label>
            </div>

            <label className="text-xs text-muted-foreground">
              Condición especial
              <input
                defaultValue={tarifa.condicion}
                onBlur={(e) => {
                  if (e.target.value !== tarifa.condicion) {
                    actualizar(tarifa.id, { condicion: e.target.value });
                  }
                }}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
              />
            </label>

            <label className="text-xs text-muted-foreground">
              Descripción
              <textarea
                defaultValue={tarifa.descripcion}
                rows={2}
                onBlur={(e) => {
                  if (e.target.value !== tarifa.descripcion) {
                    actualizar(tarifa.id, { descripcion: e.target.value });
                  }
                }}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
              />
            </label>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={accionando === tarifa.id}
                onClick={() => actualizar(tarifa.id, { activa: !tarifa.activa })}
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${
                  tarifa.activa
                    ? "border-primary/30 text-primary"
                    : "border-border text-muted-foreground"
                }`}
              >
                {tarifa.activa ? <Eye size={14} aria-hidden /> : <EyeOff size={14} aria-hidden />}
                {tarifa.activa ? "Activa" : "Inactiva"}
              </button>

              <button
                type="button"
                disabled={idx === 0 || accionando === tarifa.id}
                onClick={() => mover(idx, "arriba")}
                className="rounded-full border border-border p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-40"
                aria-label="Mover arriba"
              >
                <ArrowUp size={14} aria-hidden />
              </button>
              <button
                type="button"
                disabled={idx === tarifasFiltradas.length - 1 || accionando === tarifa.id}
                onClick={() => mover(idx, "abajo")}
                className="rounded-full border border-border p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-40"
                aria-label="Mover abajo"
              >
                <ArrowDown size={14} aria-hidden />
              </button>

              <button
                type="button"
                disabled={accionando === tarifa.id}
                onClick={() => eliminar(tarifa.id)}
                className="ml-auto inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground hover:border-destructive/50 hover:text-destructive"
              >
                <Trash2 size={14} aria-hidden />
                Eliminar
              </button>
            </div>
          </div>
        ))}
        {tarifasFiltradas.length === 0 && (
          <p className="text-sm text-muted-foreground">Todavía no hay tarifas creadas.</p>
        )}
      </div>
    </div>
  );
}
