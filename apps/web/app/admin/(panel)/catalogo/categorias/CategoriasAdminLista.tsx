"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import type { CategoriaCatalogo, NuevaCategoriaCatalogo } from "@/lib/catalogoCategoriasTypes";

type Estado = { tipo: "idle" } | { tipo: "error"; mensaje: string };

const CATEGORIA_VACIA: NuevaCategoriaCatalogo = {
  nombre: "",
  descripcion: "",
  activa: true,
};

export default function CategoriasAdminLista({
  categoriasIniciales,
}: {
  categoriasIniciales: CategoriaCatalogo[];
}) {
  const router = useRouter();
  const [categorias, setCategorias] = useState(categoriasIniciales);
  const [estado, setEstado] = useState<Estado>({ tipo: "idle" });
  const [creando, setCreando] = useState(false);
  const [accionando, setAccionando] = useState<string | null>(null);
  const [nuevaCategoria, setNuevaCategoria] = useState<NuevaCategoriaCatalogo>(CATEGORIA_VACIA);

  async function crear(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCreando(true);
    setEstado({ tipo: "idle" });
    try {
      const res = await fetch("/api/admin/catalogo/categorias", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nuevaCategoria),
      });
      const data = await res.json();
      if (!res.ok) {
        setEstado({ tipo: "error", mensaje: data.error ?? "No se pudo crear la categoría." });
        return;
      }
      setCategorias((prev) => [...prev, data.categoria].sort((a, b) => a.orden - b.orden));
      setNuevaCategoria(CATEGORIA_VACIA);
      router.refresh();
    } finally {
      setCreando(false);
    }
  }

  async function actualizar(slug: string, datos: Partial<NuevaCategoriaCatalogo>) {
    setAccionando(slug);
    setEstado({ tipo: "idle" });
    try {
      const res = await fetch(`/api/admin/catalogo/categorias/${slug}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      });
      const data = await res.json();
      if (res.ok) {
        setCategorias((prev) => prev.map((c) => (c.slug === slug ? data.categoria : c)));
        router.refresh();
      } else {
        setEstado({ tipo: "error", mensaje: data.error ?? "No se pudo actualizar la categoría." });
      }
    } finally {
      setAccionando(null);
    }
  }

  async function eliminar(slug: string) {
    if (!confirm("¿Eliminar esta categoría? Esta acción no se puede deshacer.")) return;
    setAccionando(slug);
    setEstado({ tipo: "idle" });
    try {
      const res = await fetch(`/api/admin/catalogo/categorias/${slug}`, { method: "DELETE" });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        setCategorias((prev) => prev.filter((c) => c.slug !== slug));
        router.refresh();
      } else {
        setEstado({ tipo: "error", mensaje: data?.error ?? "No se pudo eliminar la categoría." });
      }
    } finally {
      setAccionando(null);
    }
  }

  async function mover(idx: number, direccion: "arriba" | "abajo") {
    const destino = direccion === "arriba" ? idx - 1 : idx + 1;
    if (destino < 0 || destino >= categorias.length) return;

    const copia = [...categorias];
    [copia[idx], copia[destino]] = [copia[destino], copia[idx]];

    const items = copia.map((c, i) => ({ slug: c.slug, orden: i }));
    setAccionando(copia[idx].slug);
    try {
      const res = await fetch("/api/admin/catalogo/categorias/orden", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const data = await res.json();
      if (res.ok) {
        setCategorias(data.categorias);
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
        className="mt-6 grid gap-4 rounded-xl border border-border p-4 sm:grid-cols-2"
      >
        <div className="sm:col-span-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Nueva categoría
          </h2>
        </div>
        <label className="text-sm">
          Nombre
          <input
            required
            maxLength={100}
            placeholder="Ej: Pokémon"
            value={nuevaCategoria.nombre}
            onChange={(e) => setNuevaCategoria((p) => ({ ...p, nombre: e.target.value }))}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="flex items-center gap-2 self-end text-sm">
          <input
            type="checkbox"
            checked={nuevaCategoria.activa}
            onChange={(e) => setNuevaCategoria((p) => ({ ...p, activa: e.target.checked }))}
            className="h-4 w-4"
          />
          Activa (visible en /catalogo)
        </label>
        <label className="text-sm sm:col-span-2">
          Descripción (opcional)
          <textarea
            maxLength={2000}
            rows={2}
            value={nuevaCategoria.descripcion}
            onChange={(e) => setNuevaCategoria((p) => ({ ...p, descripcion: e.target.value }))}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        {estado.tipo === "error" && (
          <p className="text-sm text-destructive sm:col-span-2">{estado.mensaje}</p>
        )}
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={creando}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
          >
            <Plus size={16} aria-hidden />
            {creando ? "Creando..." : "Crear categoría"}
          </button>
        </div>
      </form>

      <div className="mt-6 space-y-3">
        {categorias.map((categoria, idx) => (
          <div key={categoria.slug} className="flex flex-col gap-3 rounded-xl border border-border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                defaultValue={categoria.nombre}
                onBlur={(e) => {
                  if (e.target.value.trim() && e.target.value !== categoria.nombre) {
                    actualizar(categoria.slug, { nombre: e.target.value.trim() });
                  }
                }}
                className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-sm font-semibold hover:border-border focus:border-border focus:outline-none"
                aria-label="Nombre"
              />
              <span className="rounded-full bg-surface px-2 py-0.5 text-xs uppercase tracking-wide text-muted-foreground">
                /{categoria.slug}
              </span>
            </div>

            <label className="text-xs text-muted-foreground">
              Descripción
              <textarea
                defaultValue={categoria.descripcion}
                rows={2}
                onBlur={(e) => {
                  if (e.target.value !== categoria.descripcion) {
                    actualizar(categoria.slug, { descripcion: e.target.value });
                  }
                }}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
              />
            </label>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={accionando === categoria.slug}
                onClick={() => actualizar(categoria.slug, { activa: !categoria.activa })}
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${
                  categoria.activa
                    ? "border-primary/30 text-primary"
                    : "border-border text-muted-foreground"
                }`}
              >
                {categoria.activa ? <Eye size={14} aria-hidden /> : <EyeOff size={14} aria-hidden />}
                {categoria.activa ? "Activa" : "Inactiva"}
              </button>

              <button
                type="button"
                disabled={idx === 0 || accionando === categoria.slug}
                onClick={() => mover(idx, "arriba")}
                className="rounded-full border border-border p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-40"
                aria-label="Mover arriba"
              >
                <ArrowUp size={14} aria-hidden />
              </button>
              <button
                type="button"
                disabled={idx === categorias.length - 1 || accionando === categoria.slug}
                onClick={() => mover(idx, "abajo")}
                className="rounded-full border border-border p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-40"
                aria-label="Mover abajo"
              >
                <ArrowDown size={14} aria-hidden />
              </button>

              <button
                type="button"
                disabled={accionando === categoria.slug}
                onClick={() => eliminar(categoria.slug)}
                className="ml-auto inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground hover:border-destructive/50 hover:text-destructive"
              >
                <Trash2 size={14} aria-hidden />
                Eliminar
              </button>
            </div>
          </div>
        ))}
        {categorias.length === 0 && (
          <p className="text-sm text-muted-foreground">Todavía no hay categorías creadas.</p>
        )}
      </div>
    </div>
  );
}
