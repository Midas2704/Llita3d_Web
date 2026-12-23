"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, Image as ImageIcon, Send, Trash2, Upload } from "lucide-react";
import {
  ETIQUETAS_ESTADO_POST_RRSS,
  ETIQUETAS_RED_SOCIAL,
  urlFotoPostRrss,
  type PostRRSS,
} from "@/lib/postsRrssCliente";

type Estado = { tipo: "idle" } | { tipo: "error"; mensaje: string };

function esHoy(fechaIso: string): boolean {
  const fecha = new Date(fechaIso);
  const hoy = new Date();
  return (
    fecha.getFullYear() === hoy.getFullYear() &&
    fecha.getMonth() === hoy.getMonth() &&
    fecha.getDate() === hoy.getDate()
  );
}

export default function CalendarioRRSSAdmin({ postsIniciales }: { postsIniciales: PostRRSS[] }) {
  const router = useRouter();
  const [posts, setPosts] = useState(postsIniciales);
  const [estado, setEstado] = useState<Estado>({ tipo: "idle" });
  const [creando, setCreando] = useState(false);
  const [subiendoFoto, setSubiendoFoto] = useState(false);
  const [fotoUrl, setFotoUrl] = useState<string | null>(null);
  const [accionando, setAccionando] = useState<string | null>(null);

  const pendientesHoy = posts.filter((p) => esHoy(p.fechaProgramada) && p.estado !== "PUBLICADO");

  async function subirFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0];
    e.target.value = "";
    if (!archivo) return;
    setSubiendoFoto(true);
    try {
      const formData = new FormData();
      formData.append("imagen", archivo);
      const res = await fetch("/api/admin/marketing/posts-rrss/subir-foto", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (res.ok) setFotoUrl(data.fotoUrl);
    } finally {
      setSubiendoFoto(false);
    }
  }

  async function crear(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formulario = e.currentTarget;
    const datos = new FormData(formulario);
    const fecha = datos.get("fecha") as string;
    const hora = (datos.get("hora") as string) || "12:00";
    setCreando(true);
    setEstado({ tipo: "idle" });
    try {
      const res = await fetch("/api/admin/marketing/posts-rrss", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fechaProgramada: new Date(`${fecha}T${hora}:00`).toISOString(),
          redSocial: datos.get("redSocial"),
          texto: datos.get("texto"),
          fotoUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEstado({ tipo: "error", mensaje: data.error ?? "No se pudo crear el post." });
        return;
      }
      setPosts((prev) =>
        [...prev, data.post].sort(
          (a, b) => new Date(a.fechaProgramada).getTime() - new Date(b.fechaProgramada).getTime(),
        ),
      );
      formulario.reset();
      setFotoUrl(null);
      router.refresh();
    } finally {
      setCreando(false);
    }
  }

  async function cambiarEstado(id: string, nuevoEstado: PostRRSS["estado"]) {
    setAccionando(id);
    try {
      const res = await fetch(`/api/admin/marketing/posts-rrss/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estado: nuevoEstado }),
      });
      const data = await res.json();
      if (res.ok) setPosts((prev) => prev.map((p) => (p.id === id ? data.post : p)));
    } finally {
      setAccionando(null);
    }
  }

  async function enviarRecordatorio(id: string) {
    setAccionando(id);
    try {
      const res = await fetch(`/api/admin/marketing/posts-rrss/${id}/enviar-recordatorio`, {
        method: "POST",
      });
      if (res.ok) {
        setPosts((prev) =>
          prev.map((p) => (p.id === id && p.estado === "BORRADOR" ? { ...p, estado: "PROGRAMADO" } : p)),
        );
        router.refresh();
      }
    } finally {
      setAccionando(null);
    }
  }

  async function eliminar(id: string) {
    if (!confirm("¿Eliminar este post de la agenda?")) return;
    setAccionando(id);
    try {
      const res = await fetch(`/api/admin/marketing/posts-rrss/${id}`, { method: "DELETE" });
      if (res.ok) setPosts((prev) => prev.filter((p) => p.id !== id));
    } finally {
      setAccionando(null);
    }
  }

  return (
    <div>
      {pendientesHoy.length > 0 && (
        <div className="mt-6 flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 p-4 text-sm text-primary">
          <Bell size={18} aria-hidden />
          Hoy toca publicar {pendientesHoy.length} post{pendientesHoy.length > 1 ? "s" : ""}.
        </div>
      )}

      <form onSubmit={crear} className="mt-6 grid gap-4 rounded-xl border border-border p-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Planificar nuevo post
          </h2>
        </div>
        <label className="text-sm">
          Fecha
          <input
            type="date"
            name="fecha"
            required
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm">
          Hora
          <input
            type="time"
            name="hora"
            defaultValue="12:00"
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm">
          Red social
          <select
            name="redSocial"
            defaultValue="TODAS"
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          >
            {Object.entries(ETIQUETAS_RED_SOCIAL).map(([valor, etiqueta]) => (
              <option key={valor} value={valor}>
                {etiqueta}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Foto (opcional)
          <label className="mt-1 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border px-3 py-2 text-sm text-muted-foreground hover:text-foreground">
            {fotoUrl ? (
              <img src={urlFotoPostRrss(fotoUrl)} alt="Foto elegida" className="h-8 w-8 rounded object-cover" />
            ) : (
              <Upload size={16} aria-hidden />
            )}
            {subiendoFoto ? "Subiendo..." : fotoUrl ? "Cambiar foto" : "Subir foto"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              disabled={subiendoFoto}
              onChange={subirFoto}
            />
          </label>
        </label>
        <label className="text-sm sm:col-span-2">
          Texto del post
          <textarea
            name="texto"
            required
            minLength={2}
            maxLength={2000}
            rows={3}
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        {estado.tipo === "error" && <p className="text-sm text-destructive sm:col-span-2">{estado.mensaje}</p>}
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={creando}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
          >
            {creando ? "Guardando..." : "Agregar a la agenda"}
          </button>
        </div>
      </form>

      <div className="mt-8 space-y-3">
        {posts.map((post) => (
          <div
            key={post.id}
            className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center ${
              esHoy(post.fechaProgramada) ? "border-primary/40 bg-primary/5" : "border-border"
            }`}
          >
            {post.fotoUrl ? (
              <img
                src={urlFotoPostRrss(post.fotoUrl)}
                alt="Foto del post"
                className="h-20 w-20 shrink-0 rounded-lg bg-background object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-surface text-muted-foreground">
                <ImageIcon size={20} aria-hidden />
              </div>
            )}
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">
                  {new Date(post.fechaProgramada).toLocaleString("es-CL", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </span>
                {esHoy(post.fechaProgramada) && (
                  <span className="rounded-full bg-primary px-2 py-0.5 font-semibold text-white">HOY</span>
                )}
                <span className="rounded-full bg-surface px-2 py-0.5">
                  {ETIQUETAS_RED_SOCIAL[post.redSocial]}
                </span>
                <select
                  value={post.estado}
                  disabled={accionando === post.id}
                  onChange={(e) => cambiarEstado(post.id, e.target.value as PostRRSS["estado"])}
                  className="rounded-full border border-border bg-background px-2 py-0.5"
                >
                  {Object.entries(ETIQUETAS_ESTADO_POST_RRSS).map(([valor, etiqueta]) => (
                    <option key={valor} value={valor}>
                      {etiqueta}
                    </option>
                  ))}
                </select>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm">{post.texto}</p>
            </div>
            <div className="flex shrink-0 gap-2 sm:flex-col">
              <button
                type="button"
                disabled={accionando === post.id}
                onClick={() => enviarRecordatorio(post.id)}
                className="inline-flex items-center justify-center gap-1 rounded-full border border-primary/30 px-3 py-1.5 text-xs font-semibold text-primary disabled:opacity-60"
              >
                <Send size={14} aria-hidden />
                Enviar recordatorio
              </button>
              <button
                type="button"
                disabled={accionando === post.id}
                onClick={() => eliminar(post.id)}
                className="inline-flex items-center justify-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:border-destructive/50 hover:text-destructive"
              >
                <Trash2 size={14} aria-hidden />
                Eliminar
              </button>
            </div>
          </div>
        ))}
        {posts.length === 0 && (
          <p className="text-sm text-muted-foreground">Todavía no hay nada planificado.</p>
        )}
      </div>
    </div>
  );
}
