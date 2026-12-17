"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ETIQUETAS_METODO_PAGO,
  METODOS_PAGO,
  METODOS_PAGO_HABILITADOS,
  type MetodoPago,
  type Pedido,
} from "@/lib/estados";

export default function CheckoutForm({ pedido }: { pedido: Pedido }) {
  const router = useRouter();
  const [metodo, setMetodo] = useState<MetodoPago>("TRANSFERENCIA");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirmar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch(`/api/mi-cuenta/pedidos/${pedido.id}/pago`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ metodo }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos iniciar el pago.");
        return;
      }
      router.refresh();
    } catch {
      setError("No pudimos iniciar el pago. Revisa tu conexión.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={confirmar} className="mt-4 space-y-4 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
      <h3 className="font-semibold">Elige tu método de pago</h3>
      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="space-y-2">
        {METODOS_PAGO.map((m) => {
          const habilitado = METODOS_PAGO_HABILITADOS.includes(m);
          return (
            <label
              key={m}
              className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
                habilitado
                  ? "cursor-pointer border-neutral-300 dark:border-neutral-700"
                  : "cursor-not-allowed border-neutral-200 text-neutral-400 dark:border-neutral-800"
              } ${metodo === m && habilitado ? "ring-2 ring-sky-600" : ""}`}
            >
              <span className="flex items-center gap-2">
                <input
                  type="radio"
                  name="metodo"
                  value={m}
                  disabled={!habilitado}
                  checked={metodo === m}
                  onChange={() => setMetodo(m)}
                />
                {ETIQUETAS_METODO_PAGO[m]}
              </span>
              {!habilitado && <span className="text-xs">Próximamente</span>}
            </label>
          );
        })}
      </div>

      <button
        type="submit"
        disabled={enviando}
        className="rounded-full bg-sky-600 px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-sky-700 disabled:opacity-60"
      >
        {enviando ? "Generando instrucciones..." : "Confirmar método de pago"}
      </button>
    </form>
  );
}
