"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function OrdenTallerForm() {
  const router = useRouter();
  const [pedidoId, setPedidoId] = useState("");
  const [productoNombre, setProductoNombre] = useState("");
  const [cantidad, setCantidad] = useState("1");
  const [fechaEntregaEstimada, setFechaEntregaEstimada] = useState("");
  const [tiempoEstimadoHoras, setTiempoEstimadoHoras] = useState("");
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
        body: JSON.stringify({
          pedidoId,
          productoNombre,
          cantidad: Number(cantidad),
          fechaEntregaEstimada,
          tiempoEstimadoHoras: tiempoEstimadoHoras === "" ? undefined : Number(tiempoEstimadoHoras),
        }),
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
    <form onSubmit={enviar} className="mt-6 max-w-xl space-y-4 rounded-xl border border-border p-4">
      {error && <p className="text-sm text-destructive">{error}</p>}

      <label className="block text-sm font-medium">
        Producto
        <input
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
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
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={cantidad}
          onChange={(e) => setCantidad(e.target.value)}
        />
      </label>

      <label className="block text-sm font-medium">
        ID de pedido (opcional)
        <input
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={pedidoId}
          onChange={(e) => setPedidoId(e.target.value)}
          placeholder="Ej: ped-1001"
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Fecha estimada de entrega (opcional)
          <input
            type="date"
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={fechaEntregaEstimada}
            onChange={(e) => setFechaEntregaEstimada(e.target.value)}
          />
        </label>
        <label className="block text-sm font-medium">
          Tiempo estimado de impresión en horas (opcional)
          <input
            type="number"
            min={0}
            step={0.5}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={tiempoEstimadoHoras}
            onChange={(e) => setTiempoEstimadoHoras(e.target.value)}
          />
        </label>
      </div>

      <button
        type="submit"
        disabled={enviando}
        className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
      >
        {enviando ? "Creando..." : "Crear orden"}
      </button>
    </form>
  );
}
