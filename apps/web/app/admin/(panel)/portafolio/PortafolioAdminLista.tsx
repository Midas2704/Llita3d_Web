"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Check, Copy, Eye, EyeOff, Images, Sparkles, Trash2, Upload } from "lucide-react";
import { urlImagenPortafolio, type TrabajoPortafolio } from "@/lib/portafolioCliente";
import type { CategoriaCatalogo } from "@/lib/catalogoCategoriasTypes";

type Estado = { tipo: "idle" } | { tipo: "error"; mensaje: string };

const TITULO_PENDIENTE = "Sin título (completar)";
const CATEGORIA_PENDIENTE = "Sin categoría";

export default function PortafolioAdminLista({
  trabajosIniciales,
  categoriasCatalogo,
}: {
  trabajosIniciales: TrabajoPortafolio[];
  categoriasCatalogo: CategoriaCatalogo[];
}) {
  const router = useRouter();
  const [trabajos, setTrabajos] = useState(trabajosIniciales);
  const [estado, setEstado] = useState<Estado>({ tipo: "idle" });
  const [subiendo, setSubiendo] = useState(false);
  const [accionando, setAccionando] = useState<string | null>(null);
  const [subiendoLote, setSubiendoLote] = useState<{ total: number; hechos: number } | null>(null);
  const [erroresLote, setErroresLote] = useState<string[]>([]);
  const [generandoCaption, setGenerandoCaption] = useState<string | null>(null);
  const [captions, setCaptions] = useState<Record<string, string>>({});
  const [copiado, setCopiado] = useState<string | null>(null);
  const [errorCaption, setErrorCaption] = useState<Record<string, string>>({});

  const nombresCategorias = Array.from(
    new Set([...categoriasCatalogo.map((c) => c.nombre), CATEGORIA_PENDIENTE]),
  );

  async function subirLote(e: React.ChangeEvent<HTMLInputElement>) {
    const archivos = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (archivos.length === 0) return;

    setErroresLote([]);
    setSubiendoLote({ total: archivos.length, hechos: 0 });
    const errores: string[] = [];

    for (const archivo of archivos) {
      const formData = new FormData();
      formData.set("titulo", TITULO_PENDIENTE);
      formData.set("categoria", CATEGORIA_PENDIENTE);
      formData.set("descripcion", "");
      formData.set("visible", "false");
      formData.set("imagen", archivo);
      try {
        const res = await fetch("/api/admin/portafolio", { method: "POST", body: formData });
        const data = await res.json();
        if (!res.ok) {
          errores.push(`${archivo.name}: ${data.error ?? "No se pudo subir."}`);
        } else {
          setTrabajos((prev) => [...prev, data.trabajo].sort((a, b) => a.orden - b.orden));
        }
      } catch {
        errores.push(`${archivo.name}: error de red.`);
      }
      setSubiendoLote((prev) => (prev ? { ...prev, hechos: prev.hechos + 1 } : prev));
    }

    setSubiendoLote(null);
    setErroresLote(errores);
    router.refresh();
  }

  async function crear(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formulario = e.currentTarget;
    const formData = new FormData(formulario);
    const visibleInput = formulario.elements.namedItem("visible") as HTMLInputElement | null;
    formData.set("visible", String(visibleInput?.checked ?? true));
    setSubiendo(true);
    setEstado({ tipo: "idle" });
    try {
      const res = await fetch("/api/admin/portafolio", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setEstado({ tipo: "error", mensaje: data.error ?? "No se pudo subir el trabajo." });
        return;
      }
      setTrabajos((prev) => [...prev, data.trabajo].sort((a, b) => a.orden - b.orden));
      formulario.reset();
      router.refresh();
    } finally {
      setSubiendo(false);
    }
  }

  async function actualizar(id: string, datos: Partial<TrabajoPortafolio>) {
    setAccionando(id);
    try {
      const res = await fetch(`/api/admin/portafolio/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      });
      const data = await res.json();
      if (res.ok) {
        setTrabajos((prev) => prev.map((t) => (t.id === id ? data.trabajo : t)));
        router.refresh();
      }
    } finally {
      setAccionando(null);
    }
  }

  async function eliminar(id: string) {
    if (!confirm("¿Eliminar este trabajo de la galería? Esta acción no se puede deshacer.")) return;
    setAccionando(id);
    try {
      const res = await fetch(`/api/admin/portafolio/${id}`, { method: "DELETE" });
      if (res.ok) {
        setTrabajos((prev) => prev.filter((t) => t.id !== id));
        router.refresh();
      }
    } finally {
      setAccionando(null);
    }
  }

  async function reemplazarImagen(id: string, archivo: File) {
    setAccionando(id);
    try {
      const formData = new FormData();
      formData.append("imagen", archivo);
      const res = await fetch(`/api/admin/portafolio/${id}/imagen`, { method: "PUT", body: formData });
      const data = await res.json();
      if (res.ok) {
        setTrabajos((prev) => prev.map((t) => (t.id === id ? data.trabajo : t)));
        router.refresh();
      }
    } finally {
      setAccionando(null);
    }
  }

  async function generarCaption(id: string) {
    setGenerandoCaption(id);
    setErrorCaption((prev) => ({ ...prev, [id]: "" }));
    try {
      const res = await fetch(`/api/admin/portafolio/${id}/generar-caption`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setErrorCaption((prev) => ({ ...prev, [id]: data.error ?? "No se pudo generar el post." }));
        return;
      }
      setCaptions((prev) => ({ ...prev, [id]: data.caption }));
    } catch {
      setErrorCaption((prev) => ({ ...prev, [id]: "Error de red." }));
    } finally {
      setGenerandoCaption(null);
    }
  }

  async function copiarCaption(id: string) {
    const texto = captions[id];
    if (!texto) return;
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(id);
      setTimeout(() => setCopiado((actual) => (actual === id ? null : actual)), 2000);
    } catch {
      setErrorCaption((prev) => ({ ...prev, [id]: "No se pudo copiar. Selecciona el texto manualmente." }));
    }
  }

  async function mover(idx: number, direccion: "arriba" | "abajo") {
    const destino = direccion === "arriba" ? idx - 1 : idx + 1;
    if (destino < 0 || destino >= trabajos.length) return;

    const copia = [...trabajos];
    [copia[idx], copia[destino]] = [copia[destino], copia[idx]];
    setTrabajos(copia);

    const items = copia.map((t, i) => ({ id: t.id, orden: i }));
    setAccionando(copia[idx].id);
    try {
      const res = await fetch("/api/admin/portafolio/orden", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const data = await res.json();
      if (res.ok) {
        setTrabajos(data.trabajos);
        router.refresh();
      }
    } finally {
      setAccionando(null);
    }
  }

  return (
    <div>
      <div className="mt-6 rounded-xl border border-border p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Carga masiva de fotos
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Sube varias fotos de una vez (una por proyecto). Cada una queda guardada por separado,
          oculta y marcada como &quot;{TITULO_PENDIENTE}&quot; para que después le pongas título,
          categoría y descripción una por una más abajo.
        </p>
        <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover">
          <Images size={16} aria-hidden />
          Elegir fotos
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            disabled={subiendoLote !== null}
            onChange={subirLote}
          />
        </label>
        {subiendoLote && (
          <p className="mt-2 text-sm text-muted-foreground">
            Subiendo {subiendoLote.hechos + 1} de {subiendoLote.total}...
          </p>
        )}
        {erroresLote.length > 0 && (
          <ul className="mt-2 space-y-1 text-sm text-destructive">
            {erroresLote.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        )}
      </div>

      <form onSubmit={crear} className="mt-6 grid gap-4 rounded-xl border border-border p-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Subir trabajo nuevo
          </h2>
        </div>
        <label className="text-sm">
          Título
          <input
            name="titulo"
            required
            minLength={2}
            maxLength={200}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm">
          Categoría
          <select
            name="categoria"
            required
            defaultValue=""
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          >
            <option value="" disabled>
              Elegir categoría...
            </option>
            {categoriasCatalogo.map((c) => (
              <option key={c.slug} value={c.nombre}>
                {c.nombre}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm sm:col-span-2">
          Descripción
          <textarea
            name="descripcion"
            maxLength={2000}
            rows={2}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm">
          Foto del trabajo (JPG, PNG o WEBP, máx. 8 MB)
          <input
            type="file"
            name="imagen"
            accept="image/jpeg,image/png,image/webp"
            required
            className="mt-1 w-full text-sm"
          />
        </label>
        <label className="flex items-center gap-2 self-end text-sm">
          <input type="checkbox" name="visible" value="true" defaultChecked className="h-4 w-4" />
          Visible en la web pública
        </label>
        {estado.tipo === "error" && (
          <p className="text-sm text-destructive sm:col-span-2">{estado.mensaje}</p>
        )}
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={subiendo}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
          >
            <Upload size={16} aria-hidden />
            {subiendo ? "Subiendo..." : "Subir trabajo"}
          </button>
        </div>
      </form>

      <div className="mt-8 space-y-3">
        {trabajos.map((trabajo, idx) => (
          <div
            key={trabajo.id}
            className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row ${
              trabajo.titulo === TITULO_PENDIENTE ? "border-primary/40 bg-primary/5" : "border-border"
            }`}
          >
            <img
              src={urlImagenPortafolio(trabajo.imagenUrl)}
              alt={trabajo.titulo}
              className="h-32 w-full rounded-lg bg-background object-contain sm:w-32"
            />
            <div className="flex-1">
              {trabajo.titulo === TITULO_PENDIENTE && (
                <span className="mb-1 inline-block rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-white">
                  Falta completar
                </span>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  defaultValue={trabajo.titulo}
                  onBlur={(e) => {
                    if (e.target.value.trim() && e.target.value !== trabajo.titulo) {
                      actualizar(trabajo.id, { titulo: e.target.value.trim() });
                    }
                  }}
                  className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-sm font-semibold hover:border-border focus:border-border focus:outline-none"
                />
                <span className="rounded-full bg-surface px-2 py-0.5 text-xs uppercase tracking-wide text-muted-foreground">
                  {trabajo.categoria}
                </span>
              </div>
              <select
                value={trabajo.categoria}
                onChange={(e) => {
                  if (e.target.value !== trabajo.categoria) {
                    actualizar(trabajo.id, { categoria: e.target.value });
                  }
                }}
                className="mt-1 w-full rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-xs text-muted-foreground hover:border-border focus:border-border focus:outline-none"
                aria-label="Categoría"
              >
                {!nombresCategorias.includes(trabajo.categoria) && (
                  <option value={trabajo.categoria}>{trabajo.categoria}</option>
                )}
                {nombresCategorias.map((nombre) => (
                  <option key={nombre} value={nombre}>
                    {nombre}
                  </option>
                ))}
              </select>
              <textarea
                defaultValue={trabajo.descripcion}
                rows={2}
                onBlur={(e) => {
                  if (e.target.value !== trabajo.descripcion) {
                    actualizar(trabajo.id, { descripcion: e.target.value });
                  }
                }}
                className="mt-1 w-full rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-sm text-muted-foreground hover:border-border focus:border-border focus:outline-none"
                aria-label="Descripción"
              />

              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={accionando === trabajo.id}
                  onClick={() => actualizar(trabajo.id, { visible: !trabajo.visible })}
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${
                    trabajo.visible
                      ? "border-primary/30 text-primary"
                      : "border-border text-muted-foreground"
                  }`}
                >
                  {trabajo.visible ? <Eye size={14} aria-hidden /> : <EyeOff size={14} aria-hidden />}
                  {trabajo.visible ? "Visible" : "Oculto"}
                </button>

                <button
                  type="button"
                  disabled={idx === 0 || accionando === trabajo.id}
                  onClick={() => mover(idx, "arriba")}
                  className="rounded-full border border-border p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-40"
                  aria-label="Mover arriba"
                >
                  <ArrowUp size={14} aria-hidden />
                </button>
                <button
                  type="button"
                  disabled={idx === trabajos.length - 1 || accionando === trabajo.id}
                  onClick={() => mover(idx, "abajo")}
                  className="rounded-full border border-border p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-40"
                  aria-label="Mover abajo"
                >
                  <ArrowDown size={14} aria-hidden />
                </button>

                <label className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground hover:text-foreground">
                  <Upload size={14} aria-hidden />
                  Cambiar foto
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const archivo = e.target.files?.[0];
                      if (archivo) reemplazarImagen(trabajo.id, archivo);
                      e.target.value = "";
                    }}
                  />
                </label>

                <button
                  type="button"
                  disabled={generandoCaption === trabajo.id}
                  onClick={() => generarCaption(trabajo.id)}
                  className="inline-flex items-center gap-1 rounded-full border border-primary/30 px-3 py-1 text-xs font-semibold text-primary disabled:opacity-60"
                >
                  <Sparkles size={14} aria-hidden />
                  {generandoCaption === trabajo.id ? "Generando..." : "Generar post"}
                </button>

                <button
                  type="button"
                  disabled={accionando === trabajo.id}
                  onClick={() => eliminar(trabajo.id)}
                  className="ml-auto inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground hover:border-destructive/50 hover:text-destructive"
                >
                  <Trash2 size={14} aria-hidden />
                  Eliminar
                </button>
              </div>

              {errorCaption[trabajo.id] && (
                <p className="mt-2 text-sm text-destructive">{errorCaption[trabajo.id]}</p>
              )}

              {captions[trabajo.id] && (
                <div className="mt-3 rounded-lg border border-primary/20 bg-primary/5 p-3">
                  <p className="whitespace-pre-wrap text-sm">{captions[trabajo.id]}</p>
                  <button
                    type="button"
                    onClick={() => copiarCaption(trabajo.id)}
                    className="mt-2 inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-white hover:bg-primary-hover"
                  >
                    {copiado === trabajo.id ? (
                      <>
                        <Check size={14} aria-hidden />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy size={14} aria-hidden />
                        Copiar caption
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
        {trabajos.length === 0 && (
          <p className="text-sm text-muted-foreground">Todavía no hay trabajos en la galería.</p>
        )}
      </div>
    </div>
  );
}
