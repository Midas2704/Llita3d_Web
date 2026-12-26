"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Power, PowerOff, Trash2 } from "lucide-react";
import type { PreguntaFrecuente } from "@/lib/faq";

type Estado = { tipo: "idle" } | { tipo: "error"; mensaje: string };

export default function FaqAdminLista({
  preguntasIniciales,
}: {
  preguntasIniciales: PreguntaFrecuente[];
}) {
  const router = useRouter();
  const [preguntas, setPreguntas] = useState(preguntasIniciales);
  const [estado, setEstado] = useState<Estado>({ tipo: "idle" });
  const [creando, setCreando] = useState(false);
  const [accionando, setAccionando] = useState<string | null>(null);

  const activas = preguntas.filter((p) => p.activa).length;

  async function crear(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formulario = e.currentTarget;
    const formData = new FormData(formulario);
    setCreando(true);
    setEstado({ tipo: "idle" });
    try {
      const res = await fetch("/api/admin/configuracion/faq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pregunta: formData.get("pregunta"),
          respuesta: formData.get("respuesta"),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEstado({ tipo: "error", mensaje: data.error ?? "No se pudo crear la pregunta." });
        return;
      }
      setPreguntas((prev) => [...prev, data.pregunta].sort((a, b) => a.orden - b.orden));
      formulario.reset();
      router.refresh();
    } finally {
      setCreando(false);
    }
  }

  async function actualizar(id: string, datos: Partial<PreguntaFrecuente>) {
    setAccionando(id);
    try {
      const res = await fetch(`/api/admin/configuracion/faq/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      });
      const data = await res.json();
      if (res.ok) {
        setPreguntas((prev) => prev.map((p) => (p.id === id ? data.pregunta : p)));
        router.refresh();
      }
    } finally {
      setAccionando(null);
    }
  }

  async function eliminar(id: string) {
    if (!confirm("¿Eliminar esta pregunta? Esta acción no se puede deshacer.")) return;
    setAccionando(id);
    try {
      const res = await fetch(`/api/admin/configuracion/faq/${id}`, { method: "DELETE" });
      if (res.ok) {
        setPreguntas((prev) => prev.filter((p) => p.id !== id));
        router.refresh();
      }
    } finally {
      setAccionando(null);
    }
  }

  async function mover(idx: number, direccion: "arriba" | "abajo") {
    const destino = direccion === "arriba" ? idx - 1 : idx + 1;
    if (destino < 0 || destino >= preguntas.length) return;

    const copia = [...preguntas];
    [copia[idx], copia[destino]] = [copia[destino], copia[idx]];
    setPreguntas(copia);

    const items = copia.map((p, i) => ({ id: p.id, orden: i }));
    setAccionando(copia[idx].id);
    try {
      const res = await fetch("/api/admin/configuracion/faq/orden", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const data = await res.json();
      if (res.ok) {
        setPreguntas(data.preguntas);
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
          <span className="font-semibold">{activas}</span> pregunta{activas === 1 ? "" : "s"} activa
          {activas === 1 ? "" : "s"} ahora mismo.{" "}
          {activas === 0
            ? "La sección FAQ está oculta en el home porque no hay ninguna pregunta activa."
            : "Estas preguntas se muestran en el home, en este orden."}
        </p>
      </div>

      <form onSubmit={crear} className="mt-6 grid gap-4 rounded-xl border border-border p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Nueva pregunta
        </h2>
        <label className="text-sm">
          Pregunta
          <input
            name="pregunta"
            required
            minLength={2}
            maxLength={300}
            placeholder="Ej: ¿Hacen envíos a regiones?"
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm">
          Respuesta
          <textarea
            name="respuesta"
            required
            minLength={2}
            maxLength={2000}
            rows={3}
            placeholder="Ej: Sí, coordinamos despacho a todo Chile..."
            className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </label>
        {estado.tipo === "error" && <p className="text-sm text-destructive">{estado.mensaje}</p>}
        <div>
          <button
            type="submit"
            disabled={creando}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
          >
            {creando ? "Creando..." : "Agregar pregunta"}
          </button>
        </div>
      </form>

      <div className="mt-8 space-y-3">
        {preguntas.map((pregunta, idx) => (
          <div key={pregunta.id} className="rounded-xl border border-border p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
              <div className="flex-1 space-y-2">
                <input
                  defaultValue={pregunta.pregunta}
                  onBlur={(e) => {
                    if (e.target.value.trim() && e.target.value !== pregunta.pregunta) {
                      actualizar(pregunta.id, { pregunta: e.target.value.trim() });
                    }
                  }}
                  className="w-full rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-sm font-semibold hover:border-border focus:border-border focus:outline-none"
                />
                <textarea
                  defaultValue={pregunta.respuesta}
                  rows={2}
                  onBlur={(e) => {
                    if (e.target.value.trim() && e.target.value !== pregunta.respuesta) {
                      actualizar(pregunta.id, { respuesta: e.target.value.trim() });
                    }
                  }}
                  className="w-full rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-sm text-muted-foreground hover:border-border focus:border-border focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={accionando === pregunta.id}
                  onClick={() => actualizar(pregunta.id, { activa: !pregunta.activa })}
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${
                    pregunta.activa ? "border-primary/30 text-primary" : "border-border text-muted-foreground"
                  }`}
                >
                  {pregunta.activa ? <Power size={14} aria-hidden /> : <PowerOff size={14} aria-hidden />}
                  {pregunta.activa ? "Activa" : "Inactiva"}
                </button>

                <button
                  type="button"
                  disabled={idx === 0 || accionando === pregunta.id}
                  onClick={() => mover(idx, "arriba")}
                  className="rounded-full border border-border p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-40"
                  aria-label="Mover arriba"
                >
                  <ArrowUp size={14} aria-hidden />
                </button>
                <button
                  type="button"
                  disabled={idx === preguntas.length - 1 || accionando === pregunta.id}
                  onClick={() => mover(idx, "abajo")}
                  className="rounded-full border border-border p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-40"
                  aria-label="Mover abajo"
                >
                  <ArrowDown size={14} aria-hidden />
                </button>

                <button
                  type="button"
                  disabled={accionando === pregunta.id}
                  onClick={() => eliminar(pregunta.id)}
                  className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground hover:border-destructive/50 hover:text-destructive"
                >
                  <Trash2 size={14} aria-hidden />
                  Eliminar
                </button>
              </div>
            </div>
          </div>
        ))}
        {preguntas.length === 0 && (
          <p className="text-sm text-muted-foreground">Todavía no hay preguntas creadas.</p>
        )}
      </div>
    </div>
  );
}
