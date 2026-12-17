"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CATEGORIAS_GASTO, ETIQUETAS_CATEGORIA_GASTO, type CategoriaGasto } from "@/lib/estadosFinanzas";

export default function GastoForm() {
  const router = useRouter();
  const [categoria, setCategoria] = useState<CategoriaGasto>("FILAMENTO");
  const [descripcion, setDescripcion] = useState("");
  const [monto, setMonto] = useState("");
  const [fecha, setFecha] = useState(() => new Date().toISOString().slice(0, 10));
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/finanzas/gastos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoria, descripcion, monto: Number(monto), fecha }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos registrar el gasto.");
        return;
      }
      router.push("/admin/finanzas");
      router.refresh();
    } catch {
      setError("No pudimos registrar el gasto. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="mt-6 max-w-xl space-y-4 rounded-xl border border-border p-4">
      {error && <p className="text-sm text-destructive">{error}</p>}

      <label className="block text-sm font-medium">
        Categoría
        <select
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={categoria}
          onChange={(e) => setCategoria(e.target.value as CategoriaGasto)}
        >
          {CATEGORIAS_GASTO.map((c) => (
            <option key={c} value={c}>
              {ETIQUETAS_CATEGORIA_GASTO[c]}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-sm font-medium">
        Descripción
        <input
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          placeholder="Ej: Compra de PLA Dorado (5kg)"
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Monto
          <input
            type="number"
            min={0}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={monto}
            onChange={(e) => setMonto(e.target.value)}
            placeholder="Ej: 45000"
          />
        </label>
        <label className="block text-sm font-medium">
          Fecha
          <input
            type="date"
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
          />
        </label>
      </div>

      <button
        type="submit"
        disabled={enviando}
        className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
      >
        {enviando ? "Guardando..." : "Registrar gasto"}
      </button>
    </form>
  );
}
