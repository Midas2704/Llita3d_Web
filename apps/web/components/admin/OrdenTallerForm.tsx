"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function OrdenTallerForm() {
  const router = useRouter();
  const [pedidoId, setPedidoId] = useState("");
  const [productoNombre, setProductoNombre] = useState("");
  const [cantidad, setCantidad] = useState("1");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/taller", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pedidoId, productoNombre, cantidad: Number(cantidad) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos crear la orden.");
        return;
      }
      router.push(`/admin/taller/${data.orden.id}`);
      router.refresh();
    } catch {
      setError("No pudimos crear la orden. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="mt-6 max-w-xl space-y-4 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
      {error && <p className="text-sm text-red-600">{error}</p>}

      <label className="block text-sm font-medium">
        Producto
        <input
          className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
          value={productoNombre}
          onChange={(e) => setProductoNombre(e.target.value)}
          placeholder="Ej: Medalla circular deportiva"
        />
      </label>

      <label className="block text-sm font-medium">
        Cantidad
        <input
          type="number"
          min={1}
          className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
          value={cantidad}
          onChange={(e) => setCantidad(e.target.value)}
        />
      </label>

      <label className="block text-sm font-medium">
        ID de pedido (opcional)
        <input
          className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
          value={pedidoId}
          onChange={(e) => setPedidoId(e.target.value)}
          placeholder="Ej: ped-1001"
        />
      </label>

      <button
        type="submit"
        disabled={enviando}
        className="rounded-full bg-sky-600 px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-sky-700 disabled:opacity-60"
      >
        {enviando ? "Creando..." : "Crear orden"}
      </button>
    </form>
  );
}
