"use client";

import { useState } from "react";
import type { ConfiguracionPagos } from "@/lib/configuracionPagos";

export default function ConfiguracionPagosForm({ configInicial }: { configInicial: ConfiguracionPagos }) {
  const [pct, setPct] = useState(String(configInicial.descuentoTransferenciaPct * 100));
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
        body: JSON.stringify({ descuentoTransferenciaPct: (Number(pct) || 0) / 100 }),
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
    <form onSubmit={guardar} className="mt-6 max-w-md space-y-4 rounded-xl border border-border p-4">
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
