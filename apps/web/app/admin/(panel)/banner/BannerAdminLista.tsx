"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Power, PowerOff, Trash2 } from "lucide-react";
import type { MensajeBanner } from "@/lib/estadosMarketing";

type Estado = { tipo: "idle" } | { tipo: "error"; mensaje: string };

export default function BannerAdminLista({
  mensajesIniciales,
}: {
  mensajesIniciales: MensajeBanner[];
}) {
  const router = useRouter();
  const [mensajes, setMensajes] = useState(mensajesIniciales);
  const [estado, setEstado] = useState<Estado>({ tipo: "idle" });
  const [creando, setCreando] = useState(false);
  const [accionando, setAccionando] = useState<string | null>(null);

  const activos = mensajes.filter((m) => m.activo).length;

  async function crear(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formulario = e.currentTarget;
    const formData = new FormData(formulario);
    setCreando(true);
    setEstado({ tipo: "idle" });
    try {
      const res = await fetch("/api/admin/banner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          texto: formData.get("texto"),
          icono: formData.get("icono"),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEstado({ tipo: "error", mensaje: data.error ?? "No se pudo crear el mensaje." });
        return;
      }
      setMensajes((prev) => [...prev, data.mensaje].sort((a, b) => a.orden - b.orden));
      formulario.reset();
      router.refresh();
    } finally {
      setCreando(false);
    }
  }

  async function actualizar(id: string, datos: Partial<MensajeBanner>) {
    setAccionando(id);
    try {
      const res = await fetch(`/api/admin/banner/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      });
      const data = await res.json();
      if (res.ok) {
        setMensajes((prev) => prev.map((m) => (m.id === id ? data.mensaje : m)));
        router.refresh();
      }
    } finally {
      setAccionando(null);
    }
  }

  async function eliminar(id: string) {
    if (!confirm("¿Eliminar este mensaje del banner? Esta acción no se puede deshacer.")) return;
    setAccionando(id);
    try {
      const res = await fetch(`/api/admin/banner/${id}`, { method: "DELETE" });
      if (res.ok) {
        setMensajes((prev) => prev.filter((m) => m.id !== id));
        router.refresh();
      }
    } finally {
      setAccionando(null);
    }
  }

  async function mover(idx: number, direccion: "arriba" | "abajo") {
    const destino = direccion === "arriba" ? idx - 1 : idx + 1;
    if (destino < 0 || destino >= mensajes.length) return;

    const copia = [...mensajes];
    [copia[idx], copia[destino]] = [copia[destino], copia[idx]];
    setMensajes(copia);

    const items = copia.map((m, i) => ({ id: m.id, orden: i }));
    setAccionando(copia[idx].id);
    try {
      const res = await fetch("/api/admin/banner/orden", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const data = await res.json();
      if (res.ok) {
        setMensajes(data.mensajes);
        router.refresh();
      }
    } finally {
      setAccionando(null);
    }
  }

  return (
    <div>
      <div className="mt-6 rounded-xl border border-border p-4">
        <p className="text-sm">
          <span className="font-semibold">{activos}</span> mensaje{activos === 1 ? "" : "s"} activo
          {activos === 1 ? "" : "s"} ahora mismo.{" "}
          {activos === 0
            ? "El banner está oculto en la web pública porque no hay ningún mensaje activo."
            : "El banner se muestra en la web con estos mensajes, intercalados."}
        </p>
      </div>

      <form onSubmit={crear} className="mt-6 grid gap-4 rounded-xl border border-border p-4 sm:grid-cols-[1fr_auto]">
        <div className="sm:col-span-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Nuevo mensaje
          </h2>
        </div>
        <label className="text-sm">
          Texto
          <input
            name="texto"
            required
            minLength={2}
            maxLength={200}
            placeholder="Ej: Inauguración: llévate un 15% de descuento"
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm">
          Ícono (opcional)
          <input
            name="icono"
            maxLength={10}
            placeholder="🎉"
            className="mt-1 w-24 rounded-lg border border-border bg-background px-3 py-2 text-sm"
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
            {creando ? "Creando..." : "Agregar mensaje"}
          </button>
        </div>
      </form>

      <div className="mt-8 space-y-3">
        {mensajes.map((mensaje, idx) => (
          <div
            key={mensaje.id}
            className="flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center"
          >
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span aria-hidden>{mensaje.icono}</span>
                <input
                  defaultValue={mensaje.texto}
                  onBlur={(e) => {
                    if (e.target.value.trim() && e.target.value !== mensaje.texto) {
                      actualizar(mensaje.id, { texto: e.target.value.trim() });
                    }
                  }}
                  className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-sm font-semibold hover:border-border focus:border-border focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={accionando === mensaje.id}
                onClick={() => actualizar(mensaje.id, { activo: !mensaje.activo })}
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${
                  mensaje.activo
                    ? "border-primary/30 text-primary"
                    : "border-border text-muted-foreground"
                }`}
              >
                {mensaje.activo ? <Power size={14} aria-hidden /> : <PowerOff size={14} aria-hidden />}
                {mensaje.activo ? "Activo" : "Inactivo"}
              </button>

              <button
                type="button"
                disabled={idx === 0 || accionando === mensaje.id}
                onClick={() => mover(idx, "arriba")}
                className="rounded-full border border-border p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-40"
                aria-label="Mover arriba"
              >
                <ArrowUp size={14} aria-hidden />
              </button>
              <button
                type="button"
                disabled={idx === mensajes.length - 1 || accionando === mensaje.id}
                onClick={() => mover(idx, "abajo")}
                className="rounded-full border border-border p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-40"
                aria-label="Mover abajo"
              >
                <ArrowDown size={14} aria-hidden />
              </button>

              <button
                type="button"
                disabled={accionando === mensaje.id}
                onClick={() => eliminar(mensaje.id)}
                className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground hover:border-destructive/50 hover:text-destructive"
              >
                <Trash2 size={14} aria-hidden />
                Eliminar
              </button>
            </div>
          </div>
        ))}
        {mensajes.length === 0 && (
          <p className="text-sm text-muted-foreground">Todavía no hay mensajes creados.</p>
        )}
      </div>
    </div>
  );
}
