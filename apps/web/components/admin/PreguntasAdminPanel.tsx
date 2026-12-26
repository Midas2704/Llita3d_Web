"use client";

import { useMemo, useState } from "react";
import { MessageCircleQuestion } from "lucide-react";
import EmptyState from "@/components/EmptyState";
import type { PreguntaProductoAdmin } from "@/lib/preguntasProducto";

type Filtro = "pendientes" | "respondidas" | "todas";

function formatearFecha(iso: string) {
  return new Intl.DateTimeFormat("es-CL", { dateStyle: "short", timeStyle: "short" }).format(new Date(iso));
}

function FilaPregunta({
  pregunta,
  onActualizada,
}: {
  pregunta: PreguntaProductoAdmin;
  onActualizada: (actualizada: PreguntaProductoAdmin) => void;
}) {
  const [respuesta, setRespuesta] = useState(pregunta.respuesta ?? "");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/preguntas/${pregunta.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ respuesta }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos guardar la respuesta.");
        return;
      }
      onActualizada(data.pregunta);
    } catch {
      setError("No pudimos guardar la respuesta. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  async function cambiarVisibilidad() {
    const res = await fetch(`/api/admin/preguntas/${pregunta.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visible: !pregunta.visible }),
    });
    const data = await res.json();
    if (res.ok) onActualizada(data.pregunta);
  }

  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">
          {pregunta.productoNombre}
        </span>
        <span className="text-xs text-muted-foreground">{formatearFecha(pregunta.creadoEn)}</span>
      </div>

      <p className="mt-2 font-semibold">
        <span className="text-primary">P:</span> {pregunta.pregunta}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">De {pregunta.nombrePreguntador}</p>

      <form onSubmit={enviar} className="mt-3 space-y-2">
        {error && <p className="rounded-lg bg-destructive/10 p-2 text-sm text-destructive">{error}</p>}
        <textarea
          rows={2}
          placeholder="Escribe la respuesta..."
          className="w-full rounded-lg border border-border bg-surface-elevated px-3 py-2 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={respuesta}
          onChange={(e) => setRespuesta(e.target.value)}
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            disabled={enviando || !respuesta.trim()}
            className="rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
          >
            {pregunta.respuesta ? "Actualizar respuesta" : "Responder"}
          </button>
          <button
            type="button"
            onClick={cambiarVisibilidad}
            className="rounded-full border border-border px-4 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            {pregunta.visible ? "Ocultar" : "Mostrar"}
          </button>
          {pregunta.respondidoPorNombre && (
            <span className="text-xs text-muted-foreground">
              Respondida por {pregunta.respondidoPorNombre}
            </span>
          )}
        </div>
      </form>
    </div>
  );
}

export default function PreguntasAdminPanel({
  preguntasIniciales,
}: {
  preguntasIniciales: PreguntaProductoAdmin[];
}) {
  const [preguntas, setPreguntas] = useState(preguntasIniciales);
  const [filtro, setFiltro] = useState<Filtro>("pendientes");

  function actualizar(actualizada: PreguntaProductoAdmin) {
    setPreguntas((prev) => prev.map((p) => (p.id === actualizada.id ? actualizada : p)));
  }

  const filtradas = useMemo(() => {
    if (filtro === "pendientes") return preguntas.filter((p) => !p.respuesta);
    if (filtro === "respondidas") return preguntas.filter((p) => p.respuesta);
    return preguntas;
  }, [preguntas, filtro]);

  const pendientesCount = preguntas.filter((p) => !p.respuesta).length;

  return (
    <div>
      <div className="mt-6 flex gap-2">
        {([
          ["pendientes", `Pendientes (${pendientesCount})`],
          ["respondidas", "Respondidas"],
          ["todas", "Todas"],
        ] as [Filtro, string][]).map(([valor, etiqueta]) => (
          <button
            key={valor}
            type="button"
            onClick={() => setFiltro(valor)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              filtro === valor ? "bg-primary text-white" : "border border-border text-muted-foreground"
            }`}
          >
            {etiqueta}
          </button>
        ))}
      </div>

      {filtradas.length === 0 && (
        <EmptyState
          icon={MessageCircleQuestion}
          title="No hay preguntas en este filtro"
          description="Las preguntas que dejen los clientes en la ficha de cada producto aparecerán aquí."
          className="mt-6"
        />
      )}

      <div className="mt-6 flex flex-col gap-4">
        {filtradas.map((p) => (
          <FilaPregunta key={p.id} pregunta={p} onActualizada={actualizar} />
        ))}
      </div>
    </div>
  );
}
