"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CANALES_CAMPANA, ETIQUETAS_CANAL_CAMPANA, type CanalCampana } from "@/lib/estadosMarketing";

export default function CampanaForm() {
  const router = useRouter();
  const [nombre, setNombre] = useState("");
  const [canal, setCanal] = useState<CanalCampana>("REDES_SOCIALES");
  const [fechaInicio, setFechaInicio] = useState(() => new Date().toISOString().slice(0, 10));
  const [fechaFin, setFechaFin] = useState("");
  const [notas, setNotas] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/marketing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre, canal, fechaInicio, fechaFin, notas }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos crear la campaña.");
        return;
      }
      router.push("/admin/marketing");
      router.refresh();
    } catch {
      setError("No pudimos crear la campaña. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="mt-6 max-w-xl space-y-4 rounded-xl border border-border p-4">
      {error && <p className="text-sm text-destructive">{error}</p>}

      <label className="block text-sm font-medium">
        Nombre
        <input
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Ej: Promoción fin de año"
        />
      </label>

      <label className="block text-sm font-medium">
        Canal
        <select
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={canal}
          onChange={(e) => setCanal(e.target.value as CanalCampana)}
        >
          {CANALES_CAMPANA.map((c) => (
            <option key={c} value={c}>
              {ETIQUETAS_CANAL_CAMPANA[c]}
            </option>
          ))}
        </select>
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Fecha de inicio
          <input
            type="date"
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={fechaInicio}
            onChange={(e) => setFechaInicio(e.target.value)}
          />
        </label>
        <label className="block text-sm font-medium">
          Fecha de término (opcional)
          <input
            type="date"
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={fechaFin}
            onChange={(e) => setFechaFin(e.target.value)}
          />
        </label>
      </div>

      <label className="block text-sm font-medium">
        Notas (opcional)
        <textarea
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          rows={3}
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
          placeholder="Ej: Público objetivo, canal de pauta, etc."
        />
      </label>

      <button
        type="submit"
        disabled={enviando}
        className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
      >
        {enviando ? "Guardando..." : "Crear campaña"}
      </button>
    </form>
  );
}
