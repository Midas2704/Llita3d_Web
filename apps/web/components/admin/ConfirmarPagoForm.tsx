"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Pedido } from "@/lib/estados";

export default function ConfirmarPagoForm({ pedido }: { pedido: Pedido }) {
  const router = useRouter();
  const [nota, setNota] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirmar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/pedidos/${pedido.id}/pago`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nota }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos confirmar el pago.");
        return;
      }
      setNota("");
      router.refresh();
    } catch {
      setError("No pudimos confirmar el pago. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={confirmar} className="mt-3 space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950">
      <h3 className="font-semibold text-amber-900 dark:text-amber-200">Confirmar pago recibido</h3>
      <p className="text-xs text-amber-800 dark:text-amber-300">
        Verifica el comprobante enviado por el cliente antes de confirmar. El pedido pasará a &quot;Pago confirmado&quot;.
      </p>
      {error && <p className="text-sm text-red-600">{error}</p>}

      <label className="block text-sm font-medium">
        Nota (opcional)
        <input
          className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
          value={nota}
          onChange={(e) => setNota(e.target.value)}
          placeholder="Ej: comprobante recibido por correo."
        />
      </label>

      <button
        type="submit"
        disabled={enviando}
        className="rounded-full bg-amber-600 px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-amber-700 disabled:opacity-60"
      >
        {enviando ? "Confirmando..." : "Confirmar pago"}
      </button>
    </form>
  );
}
