"use client";

import { useState } from "react";
import type { ConfiguracionPagos } from "@/lib/configuracionPagos";

export default function ConfiguracionPagosForm({ configInicial }: { configInicial: ConfiguracionPagos }) {
  const [pct, setPct] = useState(String(configInicial.descuentoTransferenciaPct * 100));
  const [adelantoPct, setAdelantoPct] = useState(
    String(configInicial.adelantoPedidoPersonalizadoPct * 100),
  );
  const [textoCondiciones, setTextoCondiciones] = useState(configInicial.textoCondicionesPago);
  const [pagoAlRecibir, setPagoAlRecibir] = useState(configInicial.pagoAlRecibirHabilitado);
  const [cuotasHabilitado, setCuotasHabilitado] = useState(configInicial.cuotasHabilitado);
  const [cuotasMontoMinimo, setCuotasMontoMinimo] = useState(String(configInicial.cuotasMontoMinimo));
  const [cuotasMaximas, setCuotasMaximas] = useState(String(configInicial.cuotasMaximas));
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    setMensaje(null);
    try {
      const res = await fetch("/api/admin/configuracion/pagos", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          descuentoTransferenciaPct: (Number(pct) || 0) / 100,
          adelantoPedidoPersonalizadoPct: (Number(adelantoPct) || 0) / 100,
          textoCondicionesPago: textoCondiciones,
          pagoAlRecibirHabilitado: pagoAlRecibir,
          cuotasHabilitado,
          cuotasMontoMinimo: Number(cuotasMontoMinimo) || 0,
          cuotasMaximas: Number(cuotasMaximas) || 2,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos guardar la configuración.");
        return;
      }
      setMensaje("Configuración guardada.");
    } catch {
      setError("No pudimos guardar la configuración. Revisa tu conexión.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form onSubmit={guardar} className="mt-6 max-w-md space-y-6 rounded-xl border border-border p-4">
      {error && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      {mensaje && <p className="rounded-lg bg-success/10 p-3 text-sm text-success">{mensaje}</p>}

      <label className="block text-sm font-medium">
        % de descuento por transferencia
        <input
          type="number"
          min={0}
          max={100}
          step="0.1"
          className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
          value={pct}
          onChange={(e) => setPct(e.target.value)}
        />
        <span className="mt-1 block text-xs text-muted-foreground">
          Se aplica al pagar por transferencia en el checkout, para traspasar al cliente lo que se ahorra en
          comisión de pasarela (Mercado Pago/Flow).
        </span>
      </label>

      <div className="space-y-4 border-t border-border pt-4">
        <h3 className="font-semibold">Condiciones de pago</h3>
        <p className="text-xs text-muted-foreground">
          Solo aplican a pedidos personalizados (cotizaciones evaluadas por el equipo). La tienda (compra
          inmediata) siempre cobra el 100% al momento, sin excepción.
        </p>

        <label className="block text-sm font-medium">
          % de adelanto al aprobar la cotización
          <input
            type="number"
            min={0}
            max={100}
            step="1"
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={adelantoPct}
            onChange={(e) => setAdelantoPct(e.target.value)}
          />
          <span className="mt-1 block text-xs text-muted-foreground">
            El cliente paga este % al aprobarse la cotización; el resto ({100 - (Number(adelantoPct) || 0)}%)
            queda pendiente hasta que reciba el producto.
          </span>
        </label>

        <label className="flex items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={pagoAlRecibir}
            onChange={(e) => setPagoAlRecibir(e.target.checked)}
          />
          Cobrar el saldo restante al recibir el producto
        </label>

        <label className="block text-sm font-medium">
          Texto que ven tus clientes
          <textarea
            rows={4}
            maxLength={2000}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={textoCondiciones}
            onChange={(e) => setTextoCondiciones(e.target.value)}
          />
          <span className="mt-1 block text-xs text-muted-foreground">
            Se muestra en el cotizador y en el checkout, antes de que el cliente pague.
          </span>
        </label>
      </div>

      <div className="space-y-4 border-t border-border pt-4">
        <h3 className="font-semibold">Pago en cuotas (pedidos grandes)</h3>
        <p className="text-xs text-muted-foreground">
          Si el total de un pedido (con envío) supera el monto mínimo, el cliente puede elegir en el
          checkout pagar completo o en 2-3 cuotas, en vez de hacerlo de una vez. Son cuotas manuales
          coordinadas por WhatsApp/transferencia, no cuotas de tarjeta de crédito.
        </p>

        <label className="flex items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={cuotasHabilitado}
            onChange={(e) => setCuotasHabilitado(e.target.checked)}
          />
          Ofrecer pago en cuotas para pedidos grandes
        </label>

        <label className="block text-sm font-medium">
          Monto mínimo del pedido para ofrecer cuotas (CLP)
          <input
            type="number"
            min={0}
            step="1000"
            disabled={!cuotasHabilitado}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30 disabled:opacity-60"
            value={cuotasMontoMinimo}
            onChange={(e) => setCuotasMontoMinimo(e.target.value)}
          />
        </label>

        <label className="block text-sm font-medium">
          Cuotas máximas a ofrecer
          <select
            disabled={!cuotasHabilitado}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30 disabled:opacity-60"
            value={cuotasMaximas}
            onChange={(e) => setCuotasMaximas(e.target.value)}
          >
            <option value="2">2 cuotas</option>
            <option value="3">3 cuotas</option>
          </select>
          <span className="mt-1 block text-xs text-muted-foreground">
            El cliente puede elegir cualquier número de cuotas entre 2 y este tope.
          </span>
        </label>
      </div>

      <button
        type="submit"
        disabled={guardando}
        className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
      >
        {guardando ? "Guardando..." : "Guardar"}
      </button>
    </form>
  );
}
