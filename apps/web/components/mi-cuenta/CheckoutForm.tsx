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
import type { TarifaEnvio } from "@/lib/tarifasEnvio";

const DESCRIPCION_METODO: Record<MetodoPago, string> = {
  MERCADOPAGO: "Tarjetas de crédito/débito y saldo en cuenta Mercado Pago.",
  FLOW: "Tarjetas, transferencia y más medios vía Flow.cl.",
  TRANSFERENCIA: "Transferencia directa a nuestra cuenta. Confirmamos el pago al recibir tu comprobante.",
  WEBPAY: "",
};

function formatearCLP(monto: number): string {
  return `$${Math.round(monto).toLocaleString("es-CL")}`;
}

type ElegibilidadCuotas = { elegible: boolean; cuotasMinimas: number; cuotasMaximas: number };

export default function CheckoutForm({ pedido }: { pedido: Pedido }) {
  const router = useRouter();
  const [opciones, setOpciones] = useState<OpcionesPago | null>(null);
  const [cargando, setCargando] = useState(true);
  const [metodo, setMetodo] = useState<MetodoPago>("TRANSFERENCIA");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tarifas, setTarifas] = useState<TarifaEnvio[]>([]);
  const [region, setRegion] = useState<string>(pedido.regionEnvio ?? "");
  const [actualizandoEnvio, setActualizandoEnvio] = useState(false);
  const [elegibilidadCuotas, setElegibilidadCuotas] = useState<ElegibilidadCuotas | null>(null);
  const [numeroCuotasElegidas, setNumeroCuotasElegidas] = useState(2);
  const [creandoPlanCuotas, setCreandoPlanCuotas] = useState(false);

  const [planCuotasActivo, setPlanCuotasActivo] = useState((pedido.cuotas?.length ?? 0) > 0);

  function cargarOpciones() {
    return fetch(`/api/mi-cuenta/pedidos/${pedido.id}/pago/opciones`)
      .then((res) => res.json())
      .then((data: OpcionesPago | { error: string }) => {
        if ("opciones" in data) {
          setOpciones(data);
          setMetodo((actual) => {
            const sigueDisponible = data.opciones.find((o) => o.metodo === actual && o.habilitado);
            if (sigueDisponible) return actual;
            return data.opciones.find((o) => o.habilitado)?.metodo ?? actual;
          });
        }
      });
  }

  useEffect(() => {
    let cancelado = false;
    const promesas: Promise<unknown>[] = [
      cargarOpciones(),
      fetch("/api/envios/tarifas-activas")
        .then((res) => res.json())
        .then((data: { tarifas: TarifaEnvio[] }) => {
          if (!cancelado) setTarifas(data.tarifas ?? []);
        }),
    ];
    if (!planCuotasActivo) {
      promesas.push(
        fetch(`/api/mi-cuenta/pedidos/${pedido.id}/cuotas`)
          .then((res) => res.json())
          .then((data: ElegibilidadCuotas | { error: string }) => {
            if (!cancelado && "elegible" in data) {
              setElegibilidadCuotas(data);
              setNumeroCuotasElegidas(data.cuotasMinimas);
            }
          }),
      );
    }
    Promise.all(promesas).finally(() => {
      if (!cancelado) setCargando(false);
    });
    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedido.id]);

  async function elegirPlanCuotas(e: React.FormEvent) {
    e.preventDefault();
    setCreandoPlanCuotas(true);
    setError(null);
    try {
      const res = await fetch(`/api/mi-cuenta/pedidos/${pedido.id}/cuotas`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ numeroCuotas: numeroCuotasElegidas }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos activar el pago en cuotas.");
        return;
      }
      setPlanCuotasActivo(true);
      await cargarOpciones();
      router.refresh();
    } catch {
      setError("No pudimos activar el pago en cuotas. Revisa tu conexión.");
    } finally {
      setCreandoPlanCuotas(false);
    }
  }

  async function elegirRegion(nuevaRegion: string) {
    setRegion(nuevaRegion);
    setActualizandoEnvio(true);
    try {
      await fetch(`/api/mi-cuenta/pedidos/${pedido.id}/envio`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ regionEnvio: nuevaRegion || null }),
      });
      await cargarOpciones();
    } finally {
      setActualizandoEnvio(false);
    }
  }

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

  if (!opciones) {
    return (
      <div className="mt-4 rounded-xl border border-border p-4 text-sm text-muted-foreground">
        No hay ningún pago pendiente por ahora.
      </div>
    );
  }

  const porMetodo = new Map(opciones?.opciones.map((o) => [o.metodo, o]));
  const descuentoPct = opciones ? Math.round(opciones.descuentoTransferenciaPct * 100) : 0;

  return (
    <form onSubmit={confirmar} className="mt-4 space-y-4 rounded-xl border border-border p-4">
      {opciones && opciones.etapa !== "COMPLETO" && (
        <p className="rounded-lg bg-surface-elevated p-3 text-sm">
          {opciones.etapa === "ADELANTO" &&
            `Adelanto: ${formatearCLP(opciones.totalBase)} (${Math.round(
              (opciones.totalBase / opciones.totalPedido) * 100,
            )}% del total de ${formatearCLP(opciones.totalPedido)}). El saldo se paga al recibir tu pedido.`}
          {opciones.etapa === "SALDO" &&
            `Saldo restante: ${formatearCLP(opciones.totalBase)} de un total de ${formatearCLP(opciones.totalPedido)}.`}
          {opciones.etapa === "CUOTA" &&
            `Cuota ${opciones.cuotaNumero} de ${opciones.cuotasTotal}: ${formatearCLP(
              opciones.totalBase,
            )} de un total de ${formatearCLP(opciones.totalPedido)}.`}
        </p>
      )}

      {elegibilidadCuotas?.elegible && !planCuotasActivo && (
        <form
          onSubmit={elegirPlanCuotas}
          className="space-y-3 rounded-xl border border-primary/30 bg-primary/10 p-4"
        >
          <h3 className="font-semibold">¿Prefieres pagar en cuotas?</h3>
          <p className="text-xs text-muted-foreground">
            Por el monto de este pedido puedes pagarlo en cuotas en vez de completo. Son cuotas
            manuales que coordinamos por WhatsApp/transferencia, no cuotas de tarjeta de crédito.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <select
              className="rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
              value={numeroCuotasElegidas}
              onChange={(e) => setNumeroCuotasElegidas(Number(e.target.value))}
            >
              {Array.from(
                { length: elegibilidadCuotas.cuotasMaximas - elegibilidadCuotas.cuotasMinimas + 1 },
                (_, i) => elegibilidadCuotas.cuotasMinimas + i,
              ).map((n) => (
                <option key={n} value={n}>
                  {n} cuotas
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={creandoPlanCuotas}
              className="rounded-full border border-primary px-4 py-2 text-sm font-semibold text-primary transition-transform hover:scale-105 disabled:opacity-60"
            >
              {creandoPlanCuotas ? "Activando..." : "Pagar en cuotas"}
            </button>
          </div>
        </form>
      )}
      {tarifas.length > 0 && (
        <div>
          <label className="block text-sm font-medium">
            Envío (región o comuna)
            <select
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
              value={region}
              disabled={actualizandoEnvio}
              onChange={(e) => elegirRegion(e.target.value)}
            >
              <option value="">Retiro en taller / Sin envío ($0)</option>
              {tarifas.map((t) => (
                <option key={t.id} value={t.region}>
                  {t.region} (${Math.round(t.precio).toLocaleString("es-CL")})
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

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
