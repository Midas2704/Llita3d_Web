"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ETIQUETAS_METODO_PAGO, METODOS_PAGO_CHECKOUT, type MetodoPago, type Pedido } from "@/lib/estados";

// Jefa registra un pago que recibió fuera de la plataforma (WhatsApp,
// transferencia directa acordada por fuera): cualquier monto, con
// comprobante obligatorio. No bloquea avanzar el pedido de etapa.
export default function RegistrarPagoManualForm({ pedido }: { pedido: Pedido }) {
  const router = useRouter();
  const [monto, setMonto] = useState("");
  const [metodo, setMetodo] = useState<MetodoPago>("TRANSFERENCIA");
  const [nota, setNota] = useState("");
  const [comprobante, setComprobante] = useState<File | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);

  if (pedido.saldoPendiente == null || pedido.saldoPendiente <= 0) return null;

  async function registrar(e: React.FormEvent) {
    e.preventDefault();
    if (!comprobante) {
      setError("Adjunta el comprobante del pago.");
      return;
    }
    setEnviando(true);
    setError(null);
    setMensaje(null);
    try {
      const formData = new FormData();
      formData.append("monto", monto);
      formData.append("metodo", metodo);
      formData.append("comprobante", comprobante);
      if (nota) formData.append("nota", nota);
      const res = await fetch(`/api/admin/pedidos/${pedido.id}/pagos/manual`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos registrar el pago.");
        return;
      }
      setMensaje("Pago registrado.");
      setMonto("");
      setNota("");
      setComprobante(null);
      router.refresh();
    } catch {
      setError("No pudimos registrar el pago. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={registrar} className="mt-3 space-y-3 rounded-xl border border-border p-4">
      <h3 className="font-semibold">Registrar pago recibido fuera de la plataforma</h3>
      <p className="text-xs text-muted-foreground">
        Para pagos acordados por WhatsApp o transferencia directa. Saldo pendiente: $
        {pedido.saldoPendiente.toLocaleString("es-CL")}.
      </p>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {mensaje && <p className="text-sm text-success">{mensaje}</p>}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Monto recibido
          <input
            type="number"
            min={1}
            max={pedido.saldoPendiente}
            step="1"
            required
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={monto}
            onChange={(e) => setMonto(e.target.value)}
          />
        </label>

        <label className="block text-sm font-medium">
          Método
          <select
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={metodo}
            onChange={(e) => setMetodo(e.target.value as MetodoPago)}
          >
            {METODOS_PAGO_CHECKOUT.map((m) => (
              <option key={m} value={m}>
                {ETIQUETAS_METODO_PAGO[m]}
              </option>
            ))}
          </select>
        </label>
      </div>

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
          placeholder="Ej: pagado por WhatsApp."
        />
      </label>

      <button
        type="submit"
        disabled={enviando}
        className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
      >
        {enviando ? "Registrando..." : "Registrar pago"}
      </button>
    </form>
  );
}
