"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ESTADOS_CAMPANA, ETIQUETAS_ESTADO_CAMPANA, type Campana, type EstadoCampana } from "@/lib/estadosMarketing";

export default function CampanaMetricasForm({ campana }: { campana: Campana }) {
  const router = useRouter();
  const [estado, setEstado] = useState<EstadoCampana>(campana.estado);
  const [clientesAlcanzados, setClientesAlcanzados] = useState(String(campana.clientesAlcanzados));
  const [conversiones, setConversiones] = useState(String(campana.conversiones));
  const [notas, setNotas] = useState(campana.notas);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/marketing/${campana.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          estado,
          clientesAlcanzados: Number(clientesAlcanzados),
          conversiones: Number(conversiones),
          notas,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos actualizar la campaña.");
        return;
      }
      router.refresh();
    } catch {
      setError("No pudimos actualizar la campaña. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="mt-4 space-y-3 rounded-xl border border-border p-4">
      <h3 className="font-semibold">Actualizar campaña</h3>
      {error && <p className="text-sm text-destructive">{error}</p>}

      <label className="block text-sm font-medium">
        Estado
        <select
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={estado}
          onChange={(e) => setEstado(e.target.value as EstadoCampana)}
        >
          {ESTADOS_CAMPANA.map((e) => (
            <option key={e} value={e}>
              {ETIQUETAS_ESTADO_CAMPANA[e]}
            </option>
          ))}
        </select>
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Clientes alcanzados
          <input
            type="number"
            min={0}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={clientesAlcanzados}
            onChange={(e) => setClientesAlcanzados(e.target.value)}
          />
        </label>
        <label className="block text-sm font-medium">
          Conversiones
          <input
            type="number"
            min={0}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={conversiones}
            onChange={(e) => setConversiones(e.target.value)}
          />
        </label>
      </div>

      <label className="block text-sm font-medium">
        Notas
        <textarea
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          rows={3}
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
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
