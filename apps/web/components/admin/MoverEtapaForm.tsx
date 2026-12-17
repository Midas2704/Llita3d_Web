"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ETAPAS_OPORTUNIDAD, ETIQUETAS_ETAPA, type EtapaOportunidad, type Oportunidad } from "@/lib/estadosCrm";

export default function MoverEtapaForm({ oportunidad }: { oportunidad: Oportunidad }) {
  const router = useRouter();
  const [etapa, setEtapa] = useState<EtapaOportunidad>(oportunidad.etapa);
  const [valorEstimado, setValorEstimado] = useState(
    oportunidad.valorEstimado != null ? String(oportunidad.valorEstimado) : "",
  );
  const [nota, setNota] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/oportunidades/${oportunidad.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          etapa,
          nota,
          valorEstimado: valorEstimado === "" ? undefined : Number(valorEstimado),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos actualizar la oportunidad.");
        return;
      }
      setNota("");
      router.refresh();
    } catch {
      setError("No pudimos actualizar la oportunidad. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="mt-4 space-y-3 rounded-xl border border-border p-4">
      <h3 className="font-semibold">Actualizar etapa</h3>
      {error && <p className="text-sm text-destructive">{error}</p>}

      <label className="block text-sm font-medium">
        Nueva etapa
        <select
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={etapa}
          onChange={(e) => setEtapa(e.target.value as EtapaOportunidad)}
        >
          {ETAPAS_OPORTUNIDAD.map((e) => (
            <option key={e} value={e}>
              {ETIQUETAS_ETAPA[e]}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-sm font-medium">
        Valor estimado (CLP)
        <input
          type="number"
          min={0}
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={valorEstimado}
          onChange={(e) => setValorEstimado(e.target.value)}
        />
      </label>

      <label className="block text-sm font-medium">
        Nota (opcional)
        <input
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={nota}
          onChange={(e) => setNota(e.target.value)}
          placeholder="Ej: cliente confirmó por WhatsApp."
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
