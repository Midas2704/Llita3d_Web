"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ETIQUETAS_ESTADO_COMPLETADA,
  ETIQUETAS_TIPO_MISION,
  etiquetaRecompensa,
  type MisionDisponible,
} from "@/lib/estadosMisiones";

export default function MisionesCliente({ misionesIniciales }: { misionesIniciales: MisionDisponible[] }) {
  const router = useRouter();
  const [misiones, setMisiones] = useState(misionesIniciales);
  const [abiertoId, setAbiertoId] = useState<string | null>(null);
  const [url, setUrl] = useState("");
  const [nota, setNota] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);

  async function reclamar(misionId: string) {
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch(`/api/mi-cuenta/misiones/${misionId}/reclamar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urlEvidencia: url || undefined, notaCliente: nota || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos registrar tu reclamo.");
        return;
      }
      setAbiertoId(null);
      setUrl("");
      setNota("");
      router.refresh();
      const actualizadas = misiones.map((d) =>
        d.mision.id === misionId ? { ...d, tienePendiente: true } : d,
      );
      setMisiones(actualizadas);
    } catch {
      setError("No pudimos registrar tu reclamo. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  async function canjear(completadaId: string) {
    setEnviando(true);
    setError(null);
    setMensaje(null);
    try {
      const res = await fetch(`/api/mi-cuenta/misiones/completadas/${completadaId}/canjear`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos canjear la recompensa.");
        return;
      }
      setMensaje(data.mensaje);
      router.refresh();
    } catch {
      setError("No pudimos canjear la recompensa. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="space-y-4">
      {error && <p className="text-sm text-destructive">{error}</p>}
      {mensaje && (
        <div className="rounded-xl border border-primary/30 bg-primary/10 p-4 text-sm text-primary">
          {mensaje}
        </div>
      )}

      {misiones.length === 0 && (
        <p className="text-sm text-muted-foreground">Por ahora no hay misiones activas.</p>
      )}

      {misiones.map(({ mision, vecesCompletadas, puedeCompletarDeNuevo, progresoActual, tienePendiente, completadasSinCanjear }) => (
        <div key={mision.id} className="rounded-xl border border-border bg-surface p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-semibold">{mision.nombre}</p>
              <p className="text-sm text-muted-foreground">{mision.descripcion}</p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {ETIQUETAS_TIPO_MISION[mision.tipo]}
              </p>
              <p className="mt-1 text-sm font-medium text-primary">Recompensa: {etiquetaRecompensa(mision)}</p>
            </div>
            <div className="text-right text-sm text-muted-foreground">
              {vecesCompletadas > 0 && (
                <p>
                  Completada {vecesCompletadas}/{mision.usosPorCliente}
                </p>
              )}
            </div>
          </div>

          {mision.tipo === "ACTIVIDAD" && mision.condicionValor != null && progresoActual != null && (
            <div className="mt-3">
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-elevated">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{
                    width: `${Math.min(100, (progresoActual / mision.condicionValor) * 100)}%`,
                  }}
                />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {progresoActual} / {mision.condicionValor}
              </p>
            </div>
          )}

          {completadasSinCanjear.map((c) => (
            <div key={c.id} className="mt-3 flex items-center justify-between rounded-lg bg-primary/10 p-3">
              <p className="text-sm font-medium text-primary">¡Ganaste esta recompensa!</p>
              <button
                onClick={() => canjear(c.id)}
                disabled={enviando}
                className="rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
              >
                Canjear
              </button>
            </div>
          ))}

          {mision.tipo === "RRSS" && (
            <div className="mt-3">
              {tienePendiente ? (
                <p className="text-sm text-muted-foreground">
                  {ETIQUETAS_ESTADO_COMPLETADA.PENDIENTE}: estamos revisando tu reclamo.
                </p>
              ) : puedeCompletarDeNuevo ? (
                abiertoId === mision.id ? (
                  <div className="space-y-2">
                    {mision.requiereUrl && (
                      <input
                        placeholder="Link de tu publicación (Instagram, etc.)"
                        className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                      />
                    )}
                    <input
                      placeholder="Nota (opcional)"
                      className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
                      value={nota}
                      onChange={(e) => setNota(e.target.value)}
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => reclamar(mision.id)}
                        disabled={enviando}
                        className="rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
                      >
                        Enviar
                      </button>
                      <button
                        onClick={() => setAbiertoId(null)}
                        className="rounded-full border border-border px-4 py-1.5 text-sm font-semibold"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setAbiertoId(mision.id)}
                    className="rounded-full border border-primary px-4 py-1.5 text-sm font-semibold text-primary hover:bg-primary/10"
                  >
                    Reclamar recompensa
                  </button>
                )
              ) : (
                <p className="text-sm text-muted-foreground">Ya completaste esta misión.</p>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
