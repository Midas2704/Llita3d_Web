"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import type { ArticuloBlog } from "@/lib/blog";

type Form = {
  titulo: string;
  slug: string;
  resumen: string;
  contenido: string;
  imagenDestacada: string;
  publicado: boolean;
};

function slugificar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const FORM_VACIO: Form = { titulo: "", slug: "", resumen: "", contenido: "", imagenDestacada: "", publicado: false };

function ArticuloForm({
  valorInicial,
  onGuardar,
  guardando,
  textoBoton,
}: {
  valorInicial: Form;
  onGuardar: (form: Form) => Promise<void>;
  guardando: boolean;
  textoBoton: string;
}) {
  const [form, setForm] = useState<Form>(valorInicial);
  const [slugEditadoAMano, setSlugEditadoAMano] = useState(valorInicial.slug !== "");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onGuardar(form);
      }}
      className="space-y-3 rounded-xl border border-border p-4"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium">
          Título
          <input
            required
            value={form.titulo}
            onChange={(e) => {
              const titulo = e.target.value;
              setForm((f) => ({ ...f, titulo, slug: slugEditadoAMano ? f.slug : slugificar(titulo) }));
            }}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </label>
        <label className="text-sm font-medium">
          Slug (URL)
          <input
            required
            value={form.slug}
            onChange={(e) => {
              setSlugEditadoAMano(true);
              setForm((f) => ({ ...f, slug: e.target.value }));
            }}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </label>
      </div>
      <label className="block text-sm font-medium">
        Resumen (se muestra en la lista de /blog)
        <input
          value={form.resumen}
          onChange={(e) => setForm((f) => ({ ...f, resumen: e.target.value }))}
          maxLength={300}
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
        />
      </label>
      <label className="block text-sm font-medium">
        Imagen destacada (URL, opcional)
        <input
          value={form.imagenDestacada}
          onChange={(e) => setForm((f) => ({ ...f, imagenDestacada: e.target.value }))}
          placeholder="https://..."
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
        />
      </label>
      <label className="block text-sm font-medium">
        Contenido (markdown: ## para títulos, - para listas, **negrita**)
        <textarea
          value={form.contenido}
          onChange={(e) => setForm((f) => ({ ...f, contenido: e.target.value }))}
          rows={10}
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-sm outline-none focus:border-primary"
        />
      </label>
      <label className="flex items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          checked={form.publicado}
          onChange={(e) => setForm((f) => ({ ...f, publicado: e.target.checked }))}
        />
        Publicado (visible en /blog)
      </label>
      <button
        type="submit"
        disabled={guardando}
        className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover disabled:opacity-60"
      >
        {guardando ? "Guardando..." : textoBoton}
      </button>
    </form>
  );
}

export default function BlogAdminLista({ articulosIniciales }: { articulosIniciales: ArticuloBlog[] }) {
  const router = useRouter();
  const [articulos, setArticulos] = useState(articulosIniciales);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function crear(form: Form) {
    setGuardando(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/blog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos crear el artículo.");
        return;
      }
      setArticulos((prev) => [data.articulo, ...prev]);
      router.refresh();
    } finally {
      setGuardando(false);
    }
  }

  async function guardarEdicion(id: string, form: Form) {
    setGuardando(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/blog/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos guardar los cambios.");
        return;
      }
      setArticulos((prev) => prev.map((a) => (a.id === id ? data.articulo : a)));
      setEditandoId(null);
      router.refresh();
    } finally {
      setGuardando(false);
    }
  }

  async function eliminar(id: string) {
    if (!confirm("¿Eliminar este artículo? Esta acción no se puede deshacer.")) return;
    const res = await fetch(`/api/admin/blog/${id}`, { method: "DELETE" });
    if (res.ok) {
      setArticulos((prev) => prev.filter((a) => a.id !== id));
      router.refresh();
    }
  }

  return (
    <div className="mt-6 space-y-6">
      {error && <p className="text-sm text-destructive">{error}</p>}

      <details className="rounded-xl border border-border p-4">
        <summary className="cursor-pointer font-semibold">+ Nuevo artículo</summary>
        <div className="mt-4">
          <ArticuloForm valorInicial={FORM_VACIO} onGuardar={crear} guardando={guardando} textoBoton="Crear artículo" />
        </div>
      </details>

      <div className="space-y-3">
        {articulos.map((articulo) =>
          editandoId === articulo.id ? (
            <ArticuloForm
              key={articulo.id}
              valorInicial={articulo}
              onGuardar={(form) => guardarEdicion(articulo.id, form)}
              guardando={guardando}
              textoBoton="Guardar cambios"
            />
          ) : (
            <div
              key={articulo.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4"
            >
              <div>
                <p className="font-semibold">{articulo.titulo}</p>
                <p className="text-xs text-muted-foreground">/blog/{articulo.slug}</p>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    articulo.publicado ? "bg-success/20 text-success" : "bg-surface-elevated text-muted-foreground"
                  }`}
                >
                  {articulo.publicado ? "Publicado" : "Borrador"}
                </span>
                <button
                  type="button"
                  onClick={() => setEditandoId(articulo.id)}
                  className="rounded-full border border-border px-3 py-1 text-xs font-semibold hover:border-primary hover:text-primary"
                >
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => eliminar(articulo.id)}
                  className="rounded-full border border-border p-1.5 text-destructive hover:border-destructive"
                  aria-label="Eliminar"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ),
        )}
        {articulos.length === 0 && <p className="text-sm text-muted-foreground">Aún no hay artículos.</p>}
      </div>
    </div>
  );
}
