"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { urlImagenMockup, type MockupPublico } from "@/lib/submissionsCliente";

export default function MockupAprobar({ mockupInicial }: { mockupInicial: MockupPublico }) {
  const [mockup, setMockup] = useState(mockupInicial);
  const [comentario, setComentario] = useState("");
  const [mostrarComentario, setMostrarComentario] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function aprobar() {
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch(`/api/cotizar/mockup/${mockup.referencia}/aprobar`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos registrar tu aprobación.");
        return;
      }
      setMockup(data);
    } catch {
      setError("No pudimos registrar tu aprobación. Intenta nuevamente.");
    } finally {
      setEnviando(false);
    }
  }

  async function pedirCambios() {
    if (comentario.trim().length < 3) {
      setError("Cuéntanos brevemente qué cambios necesitas.");
      return;
    }
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch(`/api/cotizar/mockup/${mockup.referencia}/rechazar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ comentario }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos enviar tu comentario.");
        return;
      }
      setMockup(data);
    } catch {
      setError("No pudimos enviar tu comentario. Intenta nuevamente.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="mx-auto max-w-xl px-4 py-12"
    >
      <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
        Mockup de tu solicitud
      </span>
      <h1 className="mt-4 text-2xl font-bold sm:text-3xl">{mockup.referencia}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Este es un mockup/preview de cómo quedaría tu diseño. Revísalo con calma: una vez que lo apruebes
        pasamos tu pedido a producción.
      </p>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={urlImagenMockup(mockup.mockupUrl)}
        alt={`Mockup de la solicitud ${mockup.referencia}`}
        className="mt-6 w-full rounded-xl border border-border"
      />

      {mockup.mockupEstado === "MOCKUP_APROBADO" && (
        <p className="mt-6 rounded-xl border border-success/30 bg-success/10 p-4 text-sm font-medium text-success">
          ¡Gracias! Ya aprobaste este mockup. Pronto pasaremos tu pedido a producción y te contactaremos por
          WhatsApp.
        </p>
      )}

      {mockup.mockupEstado === "MOCKUP_RECHAZADO" && (
        <p className="mt-6 rounded-xl border border-primary/30 bg-primary/10 p-4 text-sm font-medium text-primary">
          Recibimos tu comentario y ya estamos preparando un nuevo mockup. Te avisaremos cuando esté listo.
        </p>
      )}

      {mockup.mockupEstado === "ESPERANDO_APROBACION_MOCKUP" && (
        <div className="mt-6 space-y-3">
          {error && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

          {!mostrarComentario ? (
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={enviando}
                onClick={() => void aprobar()}
                className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
              >
                {enviando ? "Enviando..." : "Aprobar mockup"}
              </button>
              <button
                type="button"
                disabled={enviando}
                onClick={() => setMostrarComentario(true)}
                className="rounded-full border border-border px-6 py-3 text-sm font-semibold disabled:opacity-60"
              >
                Pedir cambios
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <textarea
                rows={3}
                placeholder="Cuéntanos qué cambios necesitas (color, tamaño, texto, etc.)"
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
                value={comentario}
                onChange={(e) => setComentario(e.target.value)}
              />
              <div className="flex gap-3">
                <button
                  type="button"
                  disabled={enviando}
                  onClick={() => void pedirCambios()}
                  className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
                >
                  {enviando ? "Enviando..." : "Enviar comentario"}
                </button>
                <button
                  type="button"
                  disabled={enviando}
                  onClick={() => setMostrarComentario(false)}
                  className="rounded-full border border-border px-6 py-3 text-sm font-semibold disabled:opacity-60"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}
