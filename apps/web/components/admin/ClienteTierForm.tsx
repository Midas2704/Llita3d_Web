"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Cliente, TierCliente } from "@/lib/clientes";

export default function ClienteTierForm({
  cliente,
  tiers,
}: {
  cliente: Cliente;
  tiers: TierCliente[];
}) {
  const router = useRouter();
  const [tierId, setTierId] = useState<string>(cliente.tier?.id ?? "");
  const [descuentoPersonalizado, setDescuentoPersonalizado] = useState<string>(
    cliente.descuentoPersonalizadoPct != null ? String(cliente.descuentoPersonalizadoPct) : "",
  );
  const [nombreOrganizacion, setNombreOrganizacion] = useState(cliente.nombreOrganizacion ?? "");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    setMensaje(null);
    try {
      const res = await fetch(`/api/admin/clientes/${cliente.id}/tier`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tierId: tierId || null,
          descuentoPersonalizadoPct: descuentoPersonalizado === "" ? null : Number(descuentoPersonalizado),
          nombreOrganizacion,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos guardar los cambios.");
        return;
      }
      setMensaje("Guardado.");
      router.refresh();
    } catch {
      setError("No pudimos guardar los cambios. Revisa tu conexión.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="rounded-xl border border-border p-4">
      <h2 className="text-lg font-semibold">Club / fidelización</h2>

      {cliente.tier || cliente.descuentoEfectivoPct > 0 ? (
        <span
          className="mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-white"
          style={{ backgroundColor: cliente.tier?.colorBadge ?? "#2563EB" }}
        >
          {cliente.tier ? cliente.tier.nombre : "Descuento especial"} · {cliente.descuentoEfectivoPct}% dcto.
          efectivo
        </span>
      ) : (
        <span className="mt-2 inline-block rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
          Normal · sin descuento
        </span>
      )}

      <form onSubmit={guardar} className="mt-4 space-y-4">
        {error && <p className="rounded-lg bg-destructive/10 p-2 text-xs text-destructive">{error}</p>}
        {mensaje && <p className="rounded-lg bg-success/10 p-2 text-xs text-success">{mensaje}</p>}

        <label className="block text-sm font-medium">
          Tier
          <select
            value={tierId}
            onChange={(e) => setTierId(e.target.value)}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
          >
            <option value="">Normal (sin tier)</option>
            {tiers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nombre} ({t.descuentoPorcentaje}%)
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-medium">
          Descuento personalizado (%)
          <input
            type="number"
            min={0}
            max={100}
            placeholder="Deja vacío para usar el del tier"
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
            value={descuentoPersonalizado}
            onChange={(e) => setDescuentoPersonalizado(e.target.value)}
          />
          <span className="mt-1 block text-xs text-muted-foreground">
            Para casos negociados aparte (ej. un club con precio especial): si se define, manda sobre el %
            del tier.
          </span>
        </label>

        <label className="block text-sm font-medium">
          Organización / club
          <input
            type="text"
            placeholder="Ej: Club Alto Fontova Sport"
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
            value={nombreOrganizacion}
            onChange={(e) => setNombreOrganizacion(e.target.value)}
          />
        </label>

        <button
          type="submit"
          disabled={guardando}
          className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
        >
          {guardando ? "Guardando..." : "Guardar"}
        </button>
      </form>

      {cliente.tierHistorial.length > 0 && (
        <div className="mt-5">
          <h3 className="text-sm font-semibold">Historial de cambios</h3>
          <ul className="mt-2 space-y-2">
            {cliente.tierHistorial
              .slice()
              .reverse()
              .map((e, i) => (
                <li key={i} className="text-xs text-muted-foreground">
                  {new Date(e.fecha).toLocaleString("es-CL", { dateStyle: "medium", timeStyle: "short" })} —{" "}
                  {e.tierNombre ?? "Normal"}
                  {e.descuentoPersonalizadoPct != null ? ` (dcto. personalizado ${e.descuentoPersonalizadoPct}%)` : ""}
                  {" · "}
                  {e.actor}
                </li>
              ))}
          </ul>
        </div>
      )}
    </div>
  );
}
