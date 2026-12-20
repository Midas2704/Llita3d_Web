"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Pedido } from "@/lib/estados";

export default function ConfirmarPagoForm({ pedido }: { pedido: Pedido }) {
  const router = useRouter();
  const [nota, setNota] = useState("");
  const [comprobante, setComprobante] = useState<File | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirmar(e: React.FormEvent) {
    e.preventDefault();
    if (!comprobante) {
      setError("Adjunta el comprobante del pago (captura de la transferencia, etc.).");
      return;
    }
    setEnviando(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("comprobante", comprobante);
      if (nota) formData.append("nota", nota);
      const res = await fetch(`/api/admin/pedidos/${pedido.id}/pago`, {
        method: "PATCH",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos confirmar el pago.");
        return;
      }
      setNota("");
      setComprobante(null);
      router.refresh();
    } catch {
      setError("No pudimos confirmar el pago. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={confirmar} className="mt-3 space-y-3 rounded-xl border border-warning/30 bg-warning/10 p-4">
      <h3 className="font-semibold text-warning">Confirmar pago recibido</h3>
      <p className="text-xs text-warning">
        Sube el comprobante (captura de la transferencia, etc.) para constatar el pago antes de confirmarlo.
      </p>
      {error && <p className="text-sm text-destructive">{error}</p>}

      <label className="block text-sm font-medium">
        Comprobante (obligatorio)
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          onChange={(e) => setComprobante(e.target.files?.[0] ?? null)}
        />
      </label>

      <label className="block text-sm font-medium">
        Nota (opcional)
        <input
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={nota}
          onChange={(e) => setNota(e.target.value)}
          placeholder="Ej: comprobante recibido por correo."
        />
      </label>

      <button
        type="submit"
        disabled={enviando}
        className="rounded-full bg-warning px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-warning/90 disabled:opacity-60"
      >
        {enviando ? "Confirmando..." : "Confirmar pago"}
      </button>
    </form>
  );
}
