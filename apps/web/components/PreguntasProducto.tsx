"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import type { PreguntaProducto } from "@/lib/preguntasProducto";

const LIMITE_INICIAL = 5;

function formatearFecha(iso: string): string {
  return new Date(iso).toLocaleDateString("es-CL", { day: "numeric", month: "short", year: "numeric" });
}

export default function PreguntasProducto({
  slug,
  preguntasIniciales,
  nombreCliente,
}: {
  slug: string;
  preguntasIniciales: PreguntaProducto[];
  nombreCliente?: string;
}) {
  const [preguntas, setPreguntas] = useState(preguntasIniciales);
  const [verTodas, setVerTodas] = useState(false);
  const [nombre, setNombre] = useState("");
  const [pregunta, setPregunta] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviada, setEnviada] = useState(false);

  const respondidas = preguntas.filter((p) => p.respuesta);
  const pendientes = preguntas.filter((p) => !p.respuesta);
  const visibles = verTodas ? preguntas : preguntas.slice(0, LIMITE_INICIAL);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErrorGeneral(null);

    try {
      const res = await fetch(`/api/producto/${slug}/preguntas`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombrePreguntador: nombreCliente ? undefined : nombre, pregunta }),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorGeneral(data.error ?? "No pudimos enviar tu pregunta. Intenta nuevamente.");
        return;
      }

      setPreguntas((prev) => [data.pregunta, ...prev]);
      setPregunta("");
      setNombre("");
      setEnviada(true);
    } catch {
      setErrorGeneral("No pudimos enviar tu pregunta. Revisa tu conexión e intenta nuevamente.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="mt-12 border-t border-border pt-10">
      <h2 className="text-2xl font-bold">Preguntas y respuestas</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Lo que otros han preguntado sobre este producto. Respondemos lo antes posible.
      </p>

      {preguntas.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">Todavía no hay preguntas sobre este producto.</p>
      ) : (
        <ul className="mt-4 space-y-4">
          {visibles.map((p) => (
            <li key={p.id} className="rounded-xl border border-border bg-surface p-4">
              <p className="font-semibold">
                <span className="text-primary">P:</span> {p.pregunta}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {p.nombrePreguntador} · {formatearFecha(p.creadoEn)}
              </p>
              {p.respuesta ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  <span className="font-semibold text-accent">R:</span> {p.respuesta}
                </p>
              ) : (
                <p className="mt-2 text-sm italic text-muted-foreground">Sin respuesta aún.</p>
              )}
            </li>
          ))}
        </ul>
      )}

      {preguntas.length > LIMITE_INICIAL && !verTodas && (
        <button
          type="button"
          onClick={() => setVerTodas(true)}
          className="mt-3 text-sm font-semibold text-primary hover:underline"
        >
          Ver más preguntas ({respondidas.length} respondidas, {pendientes.length} pendientes)
        </button>
      )}

      <div className="mt-8 rounded-xl border border-border bg-surface-elevated p-5">
        <h3 className="font-semibold">¿Tienes una pregunta?</h3>

        {enviada ? (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-2 text-sm text-success"
          >
            Tu pregunta fue enviada, te responderemos pronto.
          </motion.p>
        ) : (
          <form onSubmit={enviar} className="mt-3 space-y-3">
            {errorGeneral && (
              <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{errorGeneral}</p>
            )}

            {!nombreCliente && (
              <label className="block text-sm font-medium">
                Tu nombre
                <input
                  type="text"
                  required
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                />
              </label>
            )}

            <label className="block text-sm font-medium">
              Pregunta
              <textarea
                required
                rows={3}
                minLength={5}
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
                value={pregunta}
                onChange={(e) => setPregunta(e.target.value)}
              />
            </label>

            <button
              type="submit"
              disabled={enviando}
              className="rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
            >
              {enviando ? "Enviando..." : "Enviar pregunta"}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
