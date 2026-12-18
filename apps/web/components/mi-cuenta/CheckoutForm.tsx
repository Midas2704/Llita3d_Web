"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ETIQUETAS_METODO_PAGO,
  METODOS_PAGO_CHECKOUT,
  type MetodoPago,
  type OpcionesPago,
  type Pedido,
} from "@/lib/estados";

const DESCRIPCION_METODO: Record<MetodoPago, string> = {
  MERCADOPAGO: "Tarjetas de crédito/débito y saldo en cuenta Mercado Pago.",
  FLOW: "Tarjetas, transferencia y más medios vía Flow.cl.",
  TRANSFERENCIA: "Transferencia directa a nuestra cuenta. Confirmamos el pago al recibir tu comprobante.",
  WEBPAY: "",
};

function formatearCLP(monto: number): string {
  return `$${Math.round(monto).toLocaleString("es-CL")}`;
}

export default function CheckoutForm({ pedido }: { pedido: Pedido }) {
  const router = useRouter();
  const [opciones, setOpciones] = useState<OpcionesPago | null>(null);
  const [cargando, setCargando] = useState(true);
  const [metodo, setMetodo] = useState<MetodoPago>("TRANSFERENCIA");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    fetch(`/api/mi-cuenta/pedidos/${pedido.id}/pago/opciones`)
      .then((res) => res.json())
      .then((data: OpcionesPago | { error: string }) => {
        if (cancelado) return;
        if ("opciones" in data) {
          setOpciones(data);
          const primeraHabilitada = data.opciones.find((o) => o.habilitado);
          if (primeraHabilitada) setMetodo(primeraHabilitada.metodo);
        }
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });
    return () => {
      cancelado = true;
    };
  }, [pedido.id]);

  async function confirmar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      if (metodo === "MERCADOPAGO") {
        const res = await fetch(`/api/mi-cuenta/pedidos/${pedido.id}/pago/mercadopago`, {
          method: "POST",
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "No pudimos iniciar el pago con Mercado Pago.");
          return;
        }
        window.location.href = data.initPoint;
        return;
      }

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

  if (cargando) {
    return (
      <div className="mt-4 rounded-xl border border-border p-4 text-sm text-muted-foreground">
        Calculando opciones de pago...
      </div>
    );
  }

  const porMetodo = new Map(opciones?.opciones.map((o) => [o.metodo, o]));
  const descuentoPct = opciones ? Math.round(opciones.descuentoTransferenciaPct * 100) : 0;

  return (
    <form onSubmit={confirmar} className="mt-4 space-y-4 rounded-xl border border-border p-4">
      <h3 className="font-semibold">Elige cómo quieres pagar</h3>
      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="grid gap-3 sm:grid-cols-3">
        {METODOS_PAGO_CHECKOUT.map((m) => {
          const opcion = porMetodo.get(m);
          const habilitado = opcion?.habilitado ?? false;
          const seleccionado = metodo === m && habilitado;
          return (
            <label
              key={m}
              className={`flex flex-col gap-2 rounded-xl border p-4 text-sm transition ${
                habilitado ? "cursor-pointer border-border" : "cursor-not-allowed border-border opacity-60"
              } ${seleccionado ? "ring-2 ring-primary" : ""}`}
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-semibold">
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
                {!habilitado && (
                  <span className="rounded-full bg-surface-elevated px-2 py-0.5 text-xs text-muted-foreground">
                    Próximamente
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">{DESCRIPCION_METODO[m]}</p>
              {opcion && (
                <p className="text-lg font-bold">
                  {formatearCLP(opcion.monto)}
                  {m === "TRANSFERENCIA" && descuentoPct > 0 && (
                    <span className="ml-2 text-xs font-semibold text-accent">Ahorra {descuentoPct}%</span>
                  )}
                </p>
              )}
            </label>
          );
        })}
      </div>

      {opciones && descuentoPct > 0 && (
        <p className="text-xs text-muted-foreground">
          Mercado Pago y Flow cobran una comisión por cada pago; al pagar por transferencia evitas esa
          comisión y te traspasamos el {descuentoPct}% de descuento.
        </p>
      )}

      <button
        type="submit"
        disabled={enviando || !porMetodo.get(metodo)?.habilitado}
        className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
      >
        {enviando
          ? "Procesando..."
          : metodo === "MERCADOPAGO"
            ? "Pagar con Mercado Pago"
            : metodo === "FLOW"
              ? "Pagar con Flow"
              : "Confirmar transferencia"}
      </button>
    </form>
  );
}
