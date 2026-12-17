"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ESTADOS_PEDIDO, ETIQUETAS_ESTADO, type EstadoPedido, type Pedido } from "@/lib/estados";

export default function CambiarEstadoForm({ pedido }: { pedido: Pedido }) {
  const router = useRouter();
  const [estado, setEstado] = useState<EstadoPedido>(pedido.estado);
  const [total, setTotal] = useState(pedido.total != null ? String(pedido.total) : "");
  const [nota, setNota] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/pedidos/${pedido.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estado, nota, total: total === "" ? undefined : Number(total) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos actualizar el pedido.");
        return;
      }
      setNota("");
      router.refresh();
    } catch {
      setError("No pudimos actualizar el pedido. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="mt-4 space-y-3 rounded-xl border border-border p-4">
      <h3 className="font-semibold">Actualizar estado</h3>
      {error && <p className="text-sm text-destructive">{error}</p>}

      <label className="block text-sm font-medium">
        Nuevo estado
        <select
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={estado}
          onChange={(e) => setEstado(e.target.value as EstadoPedido)}
        >
          {ESTADOS_PEDIDO.map((e) => (
            <option key={e} value={e}>
              {ETIQUETAS_ESTADO[e]}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-sm font-medium">
        Total (CLP)
        <input
          type="number"
          min={0}
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={total}
          onChange={(e) => setTotal(e.target.value)}
        />
      </label>

      <label className="block text-sm font-medium">
        Nota para el cliente (opcional)
        <input
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={nota}
          onChange={(e) => setNota(e.target.value)}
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
