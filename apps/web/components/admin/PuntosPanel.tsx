"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trophy } from "lucide-react";
import type { ConfiguracionPuntos, RankingCliente } from "@/lib/puntos";

const formatoClp = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
  maximumFractionDigits: 0,
});

export default function PuntosPanel({
  configInicial,
  rankingInicial,
  puedeEditar,
}: {
  configInicial: ConfiguracionPuntos;
  rankingInicial: RankingCliente[];
  puedeEditar: boolean;
}) {
  const router = useRouter();
  const [config, setConfig] = useState(configInicial);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function guardar() {
    setGuardando(true);
    setError(null);
    setMensaje(null);
    try {
      const res = await fetch("/api/admin/puntos", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos guardar la configuración.");
        return;
      }
      setConfig(data.config);
      setMensaje("Configuración guardada.");
      router.refresh();
    } catch {
      setError("No pudimos guardar la configuración. Revisa tu conexión.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <section className="rounded-xl border border-border p-4">
        <h2 className="text-lg font-semibold">Configuración</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Define cuántos puntos se acumulan por cada compra pagada, y cuánto vale cada punto al canjearlo.
        </p>

        <div className="mt-4 space-y-4">
          <label className="block text-sm font-medium">
            Acumulación: 1 punto cada
            <div className="mt-1 flex items-center gap-2">
              <span className="text-muted-foreground">$</span>
              <input
                type="number"
                min={1}
                disabled={!puedeEditar}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30 disabled:opacity-60"
                value={config.clpPorPunto}
                onChange={(e) => setConfig((c) => ({ ...c, clpPorPunto: Number(e.target.value) || 0 }))}
              />
            </div>
            <span className="mt-1 block text-xs text-muted-foreground">CLP pagados.</span>
          </label>

          <label className="block text-sm font-medium">
            Valor de canje: 1 punto vale
            <div className="mt-1 flex items-center gap-2">
              <span className="text-muted-foreground">$</span>
              <input
                type="number"
                min={1}
                disabled={!puedeEditar}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/30 disabled:opacity-60"
                value={config.valorPuntoClp}
                onChange={(e) => setConfig((c) => ({ ...c, valorPuntoClp: Number(e.target.value) || 0 }))}
              />
            </div>
            <span className="mt-1 block text-xs text-muted-foreground">CLP de descuento.</span>
          </label>

          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              disabled={!puedeEditar}
              checked={config.activo}
              onChange={(e) => setConfig((c) => ({ ...c, activo: e.target.checked }))}
              className="h-4 w-4 rounded border-border"
            />
            Programa activo (si se desactiva, no se acumulan puntos nuevos)
          </label>

          {puedeEditar && (
            <button
              onClick={guardar}
              disabled={guardando}
              className="w-full rounded-full bg-primary py-2.5 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
            >
              {guardando ? "Guardando..." : "Guardar configuración"}
            </button>
          )}
          {mensaje && <p className="text-sm text-primary">{mensaje}</p>}
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      </section>

      <section className="rounded-xl border border-border p-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Trophy size={18} className="text-primary" />
          Ranking de clientes
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">Clientes con más puntos disponibles.</p>

        {rankingInicial.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">Todavía no hay clientes con puntos.</p>
        ) : (
          <ol className="mt-4 space-y-2">
            {rankingInicial.map((c, i) => (
              <li
                key={c.clienteId}
                className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-elevated text-xs font-semibold text-muted-foreground">
                    {i + 1}
                  </span>
                  <div>
                    <p className="font-medium">{c.nombre}</p>
                    <p className="text-xs text-muted-foreground">{c.email}</p>
                  </div>
                </div>
                <span className="font-semibold text-primary">{c.puntosSaldo.toLocaleString("es-CL")} pts</span>
              </li>
            ))}
          </ol>
        )}
        <p className="mt-4 text-xs text-muted-foreground">
          1 punto = {formatoClp.format(config.valorPuntoClp)} de descuento.
        </p>
      </section>
    </div>
  );
}
