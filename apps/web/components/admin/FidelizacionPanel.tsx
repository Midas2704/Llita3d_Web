"use client";

import { useState } from "react";
import { TIPOS_RECOMPENSA_FIDELIZACION } from "@/lib/validation";
import type { ConfigFidelizacion, TarjetaAdmin } from "@/lib/fidelizacion";

const ETIQUETAS_RECOMPENSA: Record<string, string> = {
  DESCUENTO_10PCT: "10% de descuento",
  DESCUENTO_20PCT: "20% de descuento",
  ENVIO_GRATIS: "Envío gratis",
  MATERIAL_PREMIUM: "Upgrade de material",
  PERSONALIZADO: "Recompensa personalizada",
};

export default function FidelizacionPanel({
  configInicial,
  tarjetasIniciales,
}: {
  configInicial: ConfigFidelizacion;
  tarjetasIniciales: TarjetaAdmin[];
}) {
  const [config, setConfig] = useState(configInicial);
  const [tarjetas, setTarjetas] = useState(tarjetasIniciales);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ajustando, setAjustando] = useState<string | null>(null);

  async function guardarConfig(e: React.FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    setMensaje(null);
    try {
      const res = await fetch("/api/admin/fidelizacion/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos guardar la configuración.");
        return;
      }
      setConfig(data.configuracion);
      setMensaje("Configuración guardada.");
    } catch {
      setError("No pudimos guardar la configuración. Revisa tu conexión.");
    } finally {
      setGuardando(false);
    }
  }

  async function recargarTarjetas() {
    const res = await fetch("/api/admin/fidelizacion/tarjetas");
    if (res.ok) {
      const data = await res.json();
      setTarjetas(data.tarjetas);
    }
  }

  async function canjear(tarjetaId: string, numeroRecompensa: number) {
    setAjustando(tarjetaId);
    setError(null);
    try {
      const res = await fetch(`/api/admin/fidelizacion/tarjetas/${tarjetaId}/canjear-recompensa`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ numeroRecompensa }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos canjear la recompensa.");
        return;
      }
      await recargarTarjetas();
    } finally {
      setAjustando(null);
    }
  }

  async function ajustar(tarjetaId: string) {
    const delta = Number(prompt("¿Cuántos sellos sumar? (usa negativo para restar)", "1"));
    if (!delta) return;
    const nota = prompt("Motivo del ajuste:");
    if (!nota) return;
    setAjustando(tarjetaId);
    setError(null);
    try {
      const res = await fetch(`/api/admin/fidelizacion/tarjetas/${tarjetaId}/ajustar-sellos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ delta, nota }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos ajustar los sellos.");
        return;
      }
      await recargarTarjetas();
    } finally {
      setAjustando(null);
    }
  }

  return (
    <div className="mt-6 space-y-8">
      {error && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

      <form onSubmit={guardarConfig} className="max-w-md space-y-4 rounded-xl border border-border p-4">
        {mensaje && <p className="rounded-lg bg-success/10 p-3 text-sm text-success">{mensaje}</p>}

        <label className="flex items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={config.activa}
            onChange={(e) => setConfig({ ...config, activa: e.target.checked })}
          />
          Programa activo
        </label>

        <label className="block text-sm font-medium">
          Sellos para ganar una recompensa
          <input
            type="number"
            min={1}
            max={100}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={config.sellosParaRecompensa}
            onChange={(e) => setConfig({ ...config, sellosParaRecompensa: Number(e.target.value) || 1 })}
          />
        </label>

        <label className="block text-sm font-medium">
          Tipo de recompensa
          <select
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={config.tipoRecompensa}
            onChange={(e) => setConfig({ ...config, tipoRecompensa: e.target.value as typeof config.tipoRecompensa })}
          >
            {TIPOS_RECOMPENSA_FIDELIZACION.map((tipo) => (
              <option key={tipo} value={tipo}>
                {ETIQUETAS_RECOMPENSA[tipo]}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-medium">
          Descripción visible para el cliente
          <textarea
            rows={2}
            maxLength={500}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30"
            value={config.descripcionRecompensa}
            onChange={(e) => setConfig({ ...config, descripcionRecompensa: e.target.value })}
          />
        </label>

        <label className="flex items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={config.mostrarProgresoPublico}
            onChange={(e) => setConfig({ ...config, mostrarProgresoPublico: e.target.checked })}
          />
          Mostrar el progreso en la home y en /mi-cuenta
        </label>

        <button
          type="submit"
          disabled={guardando}
          className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
        >
          {guardando ? "Guardando..." : "Guardar"}
        </button>
      </form>

      <div>
        <h2 className="font-semibold">Tarjetas de clientes</h2>
        {tarjetas.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">Todavía no hay tarjetas creadas.</p>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="bg-surface-elevated text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Cliente</th>
                  <th className="px-4 py-3">Sellos</th>
                  <th className="px-4 py-3">Recompensas</th>
                  <th className="px-4 py-3">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {tarjetas.map((t) => (
                  <tr key={t.id} className="border-t border-border">
                    <td className="px-4 py-3">
                      <p className="font-medium">{t.clienteNombre}</p>
                      <p className="text-xs text-muted-foreground">{t.clienteEmail}</p>
                    </td>
                    <td className="px-4 py-3">
                      {t.sellosActuales}/{t.sellosParaRecompensa}
                    </td>
                    <td className="px-4 py-3">
                      {t.recompensasGanadas} ganadas · {t.recompensasCanjeadas} canjeadas
                      {t.recompensasPendientes > 0 && (
                        <span className="ml-2 rounded-full bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">
                          {t.recompensasPendientes} pendiente{t.recompensasPendientes > 1 ? "s" : ""}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        {t.recompensasPendientes > 0 && (
                          <button
                            type="button"
                            disabled={ajustando === t.id}
                            onClick={() => canjear(t.id, t.recompensasGanadas - t.recompensasCanjeadas === 0 ? 1 : t.recompensasCanjeadas + 1)}
                            className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-white disabled:opacity-60"
                          >
                            Canjear recompensa
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={ajustando === t.id}
                          onClick={() => ajustar(t.id)}
                          className="rounded-full border border-border px-3 py-1 text-xs font-semibold disabled:opacity-60"
                        >
                          Ajustar sellos
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
