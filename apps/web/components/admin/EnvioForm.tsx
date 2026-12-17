"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ESTADOS_ENVIO, ETIQUETAS_ESTADO_ENVIO, type Envio, type EstadoEnvio } from "@/lib/estadosLogistica";

export default function EnvioForm({ pedidoId, envio }: { pedidoId: string; envio: Envio | undefined }) {
  const router = useRouter();
  const [transportista, setTransportista] = useState(envio?.transportista ?? "");
  const [tracking, setTracking] = useState(envio?.tracking ?? "");
  const [estado, setEstado] = useState<EstadoEnvio>(envio?.estado ?? "PREPARANDO");
  const [nota, setNota] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/logistica/${pedidoId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transportista, tracking, estado, nota }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos actualizar el envío.");
        return;
      }
      setNota("");
      router.refresh();
    } catch {
      setError("No pudimos actualizar el envío. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="mt-4 space-y-3 rounded-xl border border-border p-4">
      <h3 className="font-semibold">{envio ? "Actualizar envío" : "Registrar envío"}</h3>
      {error && <p className="text-sm text-destructive">{error}</p>}

      <label className="block text-sm font-medium">
        Transportista
        <input
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={transportista}
          onChange={(e) => setTransportista(e.target.value)}
          placeholder="Ej: Chilexpress, Retiro en taller"
        />
      </label>

      <label className="block text-sm font-medium">
        Número de tracking
        <input
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={tracking}
          onChange={(e) => setTracking(e.target.value)}
          placeholder="Ej: CHX123456789"
        />
      </label>

      <label className="block text-sm font-medium">
        Estado
        <select
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={estado}
          onChange={(e) => setEstado(e.target.value as EstadoEnvio)}
        >
          {ESTADOS_ENVIO.map((e) => (
            <option key={e} value={e}>
              {ETIQUETAS_ESTADO_ENVIO[e]}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-sm font-medium">
        Nota (opcional)
        <input
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={nota}
          onChange={(e) => setNota(e.target.value)}
          placeholder="Ej: entregado a conserjería."
        />
      </label>

      <button
        type="submit"
        disabled={enviando}
        className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
      >
        {enviando ? "Guardando..." : "Guardar"}
      </button>
    </form>
  );
}
