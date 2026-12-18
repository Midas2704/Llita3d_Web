"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Star, PackageCheck } from "lucide-react";
import type { Pedido } from "@/lib/estados";

export default function CalificarPedido({ pedido }: { pedido: Pedido }) {
  const router = useRouter();
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [estrellas, setEstrellas] = useState(5);
  const [hover, setHover] = useState(0);
  const [comentario, setComentario] = useState("");

  async function marcarRecibido() {
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch(`/api/mi-cuenta/pedidos/${pedido.id}/recibir`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos registrar la recepción.");
        return;
      }
      router.refresh();
    } catch {
      setError("No pudimos registrar la recepción. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  async function enviarCalificacion(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch(`/api/mi-cuenta/pedidos/${pedido.id}/calificar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estrellas, comentario }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos registrar tu calificación.");
        return;
      }
      router.refresh();
    } catch {
      setError("No pudimos registrar tu calificación. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  if (pedido.calificacion) {
    return (
      <div className="mt-6 rounded-xl border border-border p-4">
        <h2 className="text-lg font-semibold">Tu calificación</h2>
        <div className="mt-2 flex gap-0.5 text-primary" aria-hidden>
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              size={18}
              fill={i < pedido.calificacion!.estrellas ? "currentColor" : "none"}
              strokeWidth={1.5}
            />
          ))}
        </div>
        {pedido.calificacion.comentario && (
          <p className="mt-2 text-sm text-muted-foreground">“{pedido.calificacion.comentario}”</p>
        )}
      </div>
    );
  }

  if (pedido.estado === "LISTO") {
    return (
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/10 p-4">
        <p className="flex items-center gap-2 text-sm font-medium text-primary">
          <PackageCheck size={18} aria-hidden />
          Tu pedido está listo. Cuando lo recibas, márcalo aquí.
        </p>
        <button
          onClick={marcarRecibido}
          disabled={enviando}
          className="shrink-0 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
        >
          {enviando ? "Guardando..." : "Marcar como recibido"}
        </button>
        {error && <p className="w-full text-sm text-destructive">{error}</p>}
      </div>
    );
  }

  if (pedido.estado === "ENTREGADO") {
    return (
      <form onSubmit={enviarCalificacion} className="mt-6 space-y-3 rounded-xl border border-border p-4">
        <h2 className="text-lg font-semibold">¿Cómo fue tu experiencia?</h2>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="flex gap-1" role="radiogroup" aria-label="Calificación en estrellas">
          {Array.from({ length: 5 }).map((_, i) => {
            const valor = i + 1;
            const activo = valor <= (hover || estrellas);
            return (
              <button
                key={valor}
                type="button"
                aria-label={`${valor} estrella(s)`}
                onClick={() => setEstrellas(valor)}
                onMouseEnter={() => setHover(valor)}
                onMouseLeave={() => setHover(0)}
                className="text-primary"
              >
                <Star size={26} fill={activo ? "currentColor" : "none"} strokeWidth={1.5} />
              </button>
            );
          })}
        </div>
        <textarea
          rows={3}
          placeholder="Cuéntanos tu experiencia (opcional)"
          className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={comentario}
          onChange={(e) => setComentario(e.target.value)}
        />
        <button
          type="submit"
          disabled={enviando}
          className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
        >
          {enviando ? "Enviando..." : "Enviar calificación"}
        </button>
      </form>
    );
  }

  return null;
}
