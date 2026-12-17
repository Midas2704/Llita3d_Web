"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ItemInventario } from "@/lib/estadosInventario";

export default function AjustarStockForm({ item }: { item: ItemInventario }) {
  const router = useRouter();
  const [deltaGramos, setDeltaGramos] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/inventario/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deltaGramos: Number(deltaGramos) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos ajustar el stock.");
        return;
      }
      setDeltaGramos("");
      router.refresh();
    } catch {
      setError("No pudimos ajustar el stock. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="mt-4 space-y-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
      <h3 className="font-semibold">Ajustar stock</h3>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <p className="text-xs text-neutral-500">
        Ingresa un número positivo para sumar stock (ej: nueva compra) o negativo para descontarlo (ej: consumo en
        una impresión).
      </p>

      <label className="block text-sm font-medium">
        Gramos (+/-)
        <input
          type="number"
          className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
          value={deltaGramos}
          onChange={(e) => setDeltaGramos(e.target.value)}
          placeholder="Ej: -120 ó 1000"
        />
      </label>

      <button
        type="submit"
        disabled={enviando || deltaGramos === ""}
        className="rounded-full bg-sky-600 px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-sky-700 disabled:opacity-60"
      >
        {enviando ? "Guardando..." : "Aplicar ajuste"}
      </button>
    </form>
  );
}
