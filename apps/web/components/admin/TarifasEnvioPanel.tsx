"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { TarifaEnvio } from "@/lib/tarifasEnvio";

export default function TarifasEnvioPanel({ tarifasIniciales }: { tarifasIniciales: TarifaEnvio[] }) {
  const router = useRouter();
  const [tarifas, setTarifas] = useState(tarifasIniciales);
  const [region, setRegion] = useState("");
  const [precio, setPrecio] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function crear(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/logistica/tarifas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ region, precio: Number(precio) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No pudimos crear la tarifa.");
        return;
      }
      setTarifas((prev) => [...prev, data.tarifa]);
      setRegion("");
      setPrecio("");
      router.refresh();
    } finally {
      setEnviando(false);
    }
  }

  async function actualizar(id: string, datos: Partial<{ precio: number; activa: boolean }>) {
    const res = await fetch(`/api/admin/logistica/tarifas/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    });
    const data = await res.json();
    if (res.ok) {
      setTarifas((prev) => prev.map((t) => (t.id === id ? data.tarifa : t)));
      router.refresh();
    }
  }

  async function eliminar(id: string) {
    if (!confirm("¿Eliminar esta tarifa de envío?")) return;
    const res = await fetch(`/api/admin/logistica/tarifas/${id}`, { method: "DELETE" });
    if (res.ok) {
      setTarifas((prev) => prev.filter((t) => t.id !== id));
      router.refresh();
    }
  }

  return (
    <div className="mt-6">
      <form onSubmit={crear} className="flex flex-wrap items-end gap-3 rounded-xl border border-border p-4">
        <label className="text-sm font-medium">
          Región o comuna
          <input
            required
            className="mt-1 block w-48 rounded-lg border border-border bg-surface px-3 py-2 outline-none focus:border-primary"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            placeholder="Ej: Metropolitana o Providencia"
          />
        </label>
        <label className="text-sm font-medium">
          Precio (CLP)
          <input
            required
            type="number"
            min={0}
            className="mt-1 block w-36 rounded-lg border border-border bg-surface px-3 py-2 outline-none focus:border-primary"
            value={precio}
            onChange={(e) => setPrecio(e.target.value)}
          />
        </label>
        <button
          type="submit"
          disabled={enviando}
          className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
        >
          {enviando ? "Agregando..." : "Agregar tarifa"}
        </button>
      </form>
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}

      <div className="mt-6 overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-surface text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Región / comuna</th>
              <th className="px-4 py-3">Precio</th>
              <th className="px-4 py-3">Activa</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {tarifas.map((t) => (
              <tr key={t.id} className="border-t border-border">
                <td className="px-4 py-3 font-medium">{t.region}</td>
                <td className="px-4 py-3">
                  <input
                    type="number"
                    min={0}
                    defaultValue={t.precio}
                    onBlur={(e) => {
                      const nuevo = Number(e.target.value);
                      if (nuevo !== t.precio) actualizar(t.id, { precio: nuevo });
                    }}
                    className="w-28 rounded-lg border border-border bg-surface px-2 py-1 outline-none focus:border-primary"
                  />
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => actualizar(t.id, { activa: !t.activa })}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      t.activa ? "bg-success/15 text-success" : "bg-surface-elevated text-muted-foreground"
                    }`}
                  >
                    {t.activa ? "Activa" : "Inactiva"}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => eliminar(t.id)}
                    className="rounded-full border border-destructive/30 px-3 py-1.5 text-xs font-semibold text-destructive hover:border-destructive/50"
                  >
                    Eliminar
                  </button>
                </td>
              </tr>
            ))}
            {tarifas.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-muted-foreground">
                  Aún no hay tarifas de envío configuradas.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
