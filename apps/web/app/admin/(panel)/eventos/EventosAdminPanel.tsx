"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Images,
  Plus,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { urlImagenEvento, type Evento } from "@/lib/eventosCliente";

type Estado = { tipo: "idle" } | { tipo: "error"; mensaje: string };

export default function EventosAdminPanel({ eventosIniciales }: { eventosIniciales: Evento[] }) {
  const router = useRouter();
  const [eventos, setEventos] = useState(eventosIniciales);
  const [estado, setEstado] = useState<Estado>({ tipo: "idle" });
  const [creando, setCreando] = useState(false);
  const [accionando, setAccionando] = useState<string | null>(null);

  async function crear(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formulario = e.currentTarget;
    const formData = new FormData(formulario);
    const visibleInput = formulario.elements.namedItem("visible") as HTMLInputElement | null;
    const destacadoInput = formulario.elements.namedItem("destacado") as HTMLInputElement | null;

    const fechaFin = String(formData.get("fechaFin") ?? "").trim();
    const videoUrl = String(formData.get("videoUrl") ?? "").trim();

    const payload = {
      titulo: String(formData.get("titulo") ?? ""),
      descripcion: String(formData.get("descripcion") ?? ""),
      tipo: String(formData.get("tipo") ?? "PROXIMO"),
      fechaInicio: String(formData.get("fechaInicio") ?? ""),
      fechaFin: fechaFin || null,
      lugar: String(formData.get("lugar") ?? ""),
      videoUrl: videoUrl || null,
      destacado: destacadoInput?.checked ?? false,
      visible: visibleInput?.checked ?? true,
    };

    setCreando(true);
    setEstado({ tipo: "idle" });
    try {
      const res = await fetch("/api/admin/eventos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setEstado({ tipo: "error", mensaje: data.error ?? "No se pudo crear el evento." });
        return;
      }
      setEventos((prev) => [data.evento, ...prev]);
      formulario.reset();
      router.refresh();
    } finally {
      setCreando(false);
    }
  }

  async function actualizar(id: string, datos: Record<string, unknown>) {
    setAccionando(id);
    try {
      const res = await fetch(`/api/admin/eventos/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      });
      const data = await res.json();
      if (res.ok) {
        setEventos((prev) => prev.map((ev) => (ev.id === id ? data.evento : ev)));
        router.refresh();
      }
    } finally {
      setAccionando(null);
    }
  }

  async function eliminar(id: string) {
    if (!confirm("¿Eliminar este evento? Esta acción no se puede deshacer.")) return;
    setAccionando(id);
    try {
      const res = await fetch(`/api/admin/eventos/${id}`, { method: "DELETE" });
      if (res.ok) {
        setEventos((prev) => prev.filter((ev) => ev.id !== id));
        router.refresh();
      }
    } finally {
      setAccionando(null);
    }
  }

  async function subirFotoPortada(id: string, archivo: File) {
    setAccionando(id);
    try {
      const formData = new FormData();
      formData.append("foto", archivo);
      const res = await fetch(`/api/admin/eventos/${id}/foto-portada`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (res.ok) {
        setEventos((prev) => prev.map((ev) => (ev.id === id ? data.evento : ev)));
        router.refresh();
      }
    } finally {
      setAccionando(null);
    }
  }

  async function agregarFotosGaleria(id: string, archivos: FileList) {
    setAccionando(id);
    try {
      for (const archivo of Array.from(archivos)) {
        const formData = new FormData();
        formData.append("foto", archivo);
        const res = await fetch(`/api/admin/eventos/${id}/galeria`, { method: "POST", body: formData });
        const data = await res.json();
        if (res.ok) {
          setEventos((prev) => prev.map((ev) => (ev.id === id ? data.evento : ev)));
        }
      }
      router.refresh();
    } finally {
      setAccionando(null);
    }
  }

  async function eliminarFotoGaleria(id: string, fotoIndex: number) {
    setAccionando(id);
    try {
      const res = await fetch(`/api/admin/eventos/${id}/galeria/${fotoIndex}`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok) {
        setEventos((prev) => prev.map((ev) => (ev.id === id ? data.evento : ev)));
        router.refresh();
      }
    } finally {
      setAccionando(null);
    }
  }

  async function mover(idx: number, direccion: "arriba" | "abajo") {
    const destino = direccion === "arriba" ? idx - 1 : idx + 1;
    if (destino < 0 || destino >= eventos.length) return;

    const copia = [...eventos];
    [copia[idx], copia[destino]] = [copia[destino], copia[idx]];
    setEventos(copia);

    const items = copia.map((ev, i) => ({ id: ev.id, orden: i }));
    setAccionando(copia[idx].id);
    try {
      const res = await fetch("/api/admin/eventos/orden", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const data = await res.json();
      if (res.ok) {
        setEventos(data.eventos);
        router.refresh();
      }
    } finally {
      setAccionando(null);
    }
  }

  return (
    <div>
      <form onSubmit={crear} className="mt-6 grid gap-4 rounded-xl border border-border p-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Crear evento nuevo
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
          Tipo
          <select
            name="tipo"
            defaultValue="PROXIMO"
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          >
            <option value="PROXIMO">Próximo evento</option>
            <option value="PASADO">Experiencia pasada</option>
          </select>
        </label>
        <label className="text-sm">
          Fecha de inicio
          <input
            type="date"
            name="fechaInicio"
            required
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm">
          Fecha de término (opcional)
          <input
            type="date"
            name="fechaFin"
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm sm:col-span-2">
          Lugar
          <input
            name="lugar"
            maxLength={200}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm sm:col-span-2">
          Descripción
          <textarea
            name="descripcion"
            maxLength={4000}
            rows={3}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm sm:col-span-2">
          Video (URL de YouTube o Vimeo, opcional)
          <input
            name="videoUrl"
            type="url"
            placeholder="https://www.youtube.com/watch?v=..."
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="visible" value="true" defaultChecked className="h-4 w-4" />
          Visible en la web pública
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="destacado" value="true" className="h-4 w-4" />
          Destacado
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
            {creando ? "Creando..." : "Crear evento"}
          </button>
        </div>
      </form>

      <div className="mt-8 space-y-4">
        {eventos.map((evento, idx) => (
          <div key={evento.id} className="rounded-xl border border-border p-4">
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="sm:w-40">
                {evento.fotoPortadaUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={urlImagenEvento(evento.fotoPortadaUrl)}
                    alt={evento.titulo}
                    className="h-32 w-full rounded-lg bg-background object-contain"
                  />
                ) : (
                  <div className="flex h-32 w-full items-center justify-center rounded-lg bg-primary/5 text-xs text-muted-foreground">
                    Sin foto de portada
                  </div>
                )}
                <label className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground hover:text-foreground">
                  <Upload size={13} aria-hidden />
                  Portada
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const archivo = e.target.files?.[0];
                      if (archivo) subirFotoPortada(evento.id, archivo);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>

              <div className="flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <input
                    defaultValue={evento.titulo}
                    onBlur={(e) => {
                      if (e.target.value.trim() && e.target.value !== evento.titulo) {
                        actualizar(evento.id, { titulo: e.target.value.trim() });
                      }
                    }}
                    className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-sm font-semibold hover:border-border focus:border-border focus:outline-none"
                  />
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${
                      evento.tipo === "PROXIMO" ? "bg-primary/15 text-primary" : "bg-surface text-muted-foreground"
                    }`}
                  >
                    {evento.tipo === "PROXIMO" ? "Próximo" : "Pasado"}
                  </span>
                </div>

                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  <label className="text-xs text-muted-foreground">
                    Tipo
                    <select
                      value={evento.tipo}
                      onChange={(e) => actualizar(evento.id, { tipo: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-border bg-background px-2 py-1 text-sm"
                    >
                      <option value="PROXIMO">Próximo</option>
                      <option value="PASADO">Pasado</option>
                    </select>
                  </label>
                  <label className="text-xs text-muted-foreground">
                    Fecha inicio
                    <input
                      type="date"
                      defaultValue={evento.fechaInicio}
                      onBlur={(e) => {
                        if (e.target.value && e.target.value !== evento.fechaInicio) {
                          actualizar(evento.id, { fechaInicio: e.target.value });
                        }
                      }}
                      className="mt-1 w-full rounded-lg border border-border bg-background px-2 py-1 text-sm"
                    />
                  </label>
                  <label className="text-xs text-muted-foreground">
                    Lugar
                    <input
                      defaultValue={evento.lugar}
                      onBlur={(e) => {
                        if (e.target.value !== evento.lugar) {
                          actualizar(evento.id, { lugar: e.target.value });
                        }
                      }}
                      className="mt-1 w-full rounded-lg border border-border bg-background px-2 py-1 text-sm"
                    />
                  </label>
                </div>

                <textarea
                  defaultValue={evento.descripcion}
                  rows={2}
                  onBlur={(e) => {
                    if (e.target.value !== evento.descripcion) {
                      actualizar(evento.id, { descripcion: e.target.value });
                    }
                  }}
                  className="mt-2 w-full rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-sm text-muted-foreground hover:border-border focus:border-border focus:outline-none"
                  aria-label="Descripción"
                />

                <input
                  defaultValue={evento.videoUrl ?? ""}
                  placeholder="URL de video (YouTube/Vimeo)"
                  onBlur={(e) => {
                    if (e.target.value !== (evento.videoUrl ?? "")) {
                      actualizar(evento.id, { videoUrl: e.target.value || null });
                    }
                  }}
                  className="mt-2 w-full rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-xs text-muted-foreground hover:border-border focus:border-border focus:outline-none"
                  aria-label="Video"
                />

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={accionando === evento.id}
                    onClick={() => actualizar(evento.id, { visible: !evento.visible })}
                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${
                      evento.visible ? "border-primary/30 text-primary" : "border-border text-muted-foreground"
                    }`}
                  >
                    {evento.visible ? <Eye size={14} aria-hidden /> : <EyeOff size={14} aria-hidden />}
                    {evento.visible ? "Visible" : "Oculto"}
                  </button>
                  <button
                    type="button"
                    disabled={accionando === evento.id}
                    onClick={() => actualizar(evento.id, { destacado: !evento.destacado })}
                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${
                      evento.destacado ? "border-primary/30 text-primary" : "border-border text-muted-foreground"
                    }`}
                  >
                    <Star size={14} aria-hidden />
                    Destacado
                  </button>

                  <button
                    type="button"
                    disabled={idx === 0 || accionando === evento.id}
                    onClick={() => mover(idx, "arriba")}
                    className="rounded-full border border-border p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-40"
                    aria-label="Mover arriba"
                  >
                    <ArrowUp size={14} aria-hidden />
                  </button>
                  <button
                    type="button"
                    disabled={idx === eventos.length - 1 || accionando === evento.id}
                    onClick={() => mover(idx, "abajo")}
                    className="rounded-full border border-border p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-40"
                    aria-label="Mover abajo"
                  >
                    <ArrowDown size={14} aria-hidden />
                  </button>

                  <button
                    type="button"
                    disabled={accionando === evento.id}
                    onClick={() => eliminar(evento.id)}
                    className="ml-auto inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground hover:border-destructive/50 hover:text-destructive"
                  >
                    <Trash2 size={14} aria-hidden />
                    Eliminar
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-4 border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Galería ({evento.galeria.length})
                </p>
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground hover:text-foreground">
                  <Images size={13} aria-hidden />
                  Agregar fotos
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        agregarFotosGaleria(evento.id, e.target.files);
                      }
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
              {evento.galeria.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {evento.galeria.map((foto, fotoIdx) => (
                    <div key={fotoIdx} className="relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={urlImagenEvento(foto.url)}
                        alt={foto.caption || evento.titulo}
                        className="h-20 w-full rounded-lg bg-background object-contain"
                      />
                      <button
                        type="button"
                        onClick={() => eliminarFotoGaleria(evento.id, fotoIdx)}
                        className="absolute right-1 top-1 rounded-full bg-background/90 p-1 text-destructive"
                        aria-label="Eliminar foto"
                      >
                        <Trash2 size={12} aria-hidden />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {eventos.length === 0 && (
          <p className="text-sm text-muted-foreground">Todavía no hay eventos creados.</p>
        )}
      </div>
    </div>
  );
}
